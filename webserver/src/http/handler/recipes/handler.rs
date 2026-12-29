use galvyn::core::Module;
use galvyn::core::re_exports::axum::extract::Path;
use galvyn::core::stuff::api_error::ApiError;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_error::FormErrors;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::core::stuff::schema::List;
use galvyn::core::stuff::schema::SchemaDateTime;
use galvyn::core::stuff::schema::SingleUuid;
use galvyn::delete;
use galvyn::get;
use galvyn::post;
use galvyn::put;
use galvyn::rorm::Database;

use super::schema::CreateOrUpdateRecipeErrors;
use super::schema::CreateRecipe;
use super::schema::UpdateRecipe;
use crate::http::handler::ingredients::schema::FullIngredient;
use crate::http::handler::recipes::schema::FullRecipe;
use crate::http::handler::recipes::schema::SimpleRecipeWithTags;
use crate::http::handler::recipes::schema::Step;
use crate::http::handler::tags::schema::SimpleTag;
use crate::http::handler::users::schema::SimpleUser;
use crate::models::recipes;
use crate::models::recipes::Recipe;
use crate::models::recipes::RecipeCreateParams;
use crate::models::recipes::RecipeName;
use crate::models::recipes::RecipeUpdateParams;
use crate::models::recipes::RecipeUuid;
use crate::models::recipes::amount::Amount;
use crate::models::recipes::ingredients::RecipeIngredientInsertParams;
use crate::models::recipes::servings::Servings;
use crate::models::recipes::servings::ServingsError;
use crate::models::recipes::source_url::SourceUrl;
use crate::models::recipes::source_url::SourceUrlError;
use crate::models::recipes::steps::RecipeStepInsertParams;
use crate::models::user::User;

/// Retrieves all recipes with their associated tags.
#[get("/all")]
pub async fn get_all_recipes() -> ApiResult<ApiJson<List<SimpleRecipeWithTags>>> {
    let mut tx = Database::global().start_transaction().await?;
    let recipes = Recipe::query_all(&mut tx).await?;
    tx.commit().await?;

    Ok(ApiJson(List {
        list: recipes
            .into_iter()
            .map(SimpleRecipeWithTags::from)
            .collect(),
    }))
}

/// Retrieves a recipe by its UUID.
#[get("/{recipe_uuid}")]
pub async fn get_recipe(Path(recipe_uuid): Path<RecipeUuid>) -> ApiResult<ApiJson<FullRecipe>> {
    let mut tx = Database::global().start_transaction().await?;

    let Some(recipe) = recipes::FullRecipe::query_by_uuid(&mut tx, recipe_uuid).await? else {
        return Err(ApiError::bad_request("Recipe not found"));
    };

    let Some(user) = User::query_by_uuid(&mut tx, recipe.user).await? else {
        return Err(ApiError::bad_request("User not found"));
    };

    tx.commit().await?;
    Ok(ApiJson(FullRecipe {
        uuid: recipe.uuid,
        name: recipe.name.into(),
        description: recipe.description,
        user: SimpleUser::from(user),
        ingredients: recipe
            .ingredients
            .into_iter()
            .map(FullIngredient::from)
            .collect(),
        tags: recipe.tags.into_iter().map(SimpleTag::from).collect(),
        steps: recipe.steps.into_iter().map(Step::from).collect(),
        servings: recipe.servings.get(),
        source_url: recipe.source_url.map(|x| x.into_inner()),
        created_at: SchemaDateTime(recipe.created_at),
        edited_at: recipe.edited_at.map(SchemaDateTime),
    }))
}

/// Creates a new recipe.
#[post("/")]
pub async fn create_recipe(
    user: User,
    ApiJson(request): ApiJson<CreateRecipe>,
) -> ApiResult<ApiJson<SingleUuid>, CreateOrUpdateRecipeErrors> {
    let mut tx = Database::global().start_transaction().await?;

    let mut errors = FormErrors::<CreateOrUpdateRecipeErrors>::new();
    let ingredients = ingredient_params(request.ingredients, &mut errors);
    let Some(name) = RecipeName::new(&mut tx, request.name).await? else {
        errors.name_already_exists = true;
        return errors.fail();
    };
    let source_url = match request.source_url.map(SourceUrl::new).transpose() {
        Ok(source_url) => source_url,
        Err(SourceUrlError::NoHttps) => {
            errors.only_https = true;
            None
        }
        Err(SourceUrlError::NoDomain) => {
            errors.invalid_domain = true;
            None
        }
    };
    let servings = match Servings::new(request.servings) {
        Ok(servings) => servings,
        Err(ServingsError::Range) => {
            errors.invalid_servings = true;
            return errors.fail();
        }
    };
    errors.check()?;

    let recipe = Recipe::create(
        &mut tx,
        RecipeCreateParams {
            name,
            description: request.description,
            servings,
            source_url,
            user: user.uuid,
            ingredients,
            steps: step_params(request.steps),
            tags: request.tags,
        },
    )
    .await?;

    tx.commit().await?;
    Ok(ApiJson(SingleUuid {
        uuid: recipe.uuid.into_inner(),
    }))
}

/// Updates an existing recipe based on its UUID.
#[put("/{recipe_uuid}")]
pub async fn update_recipe(
    Path(recipe_uuid): Path<RecipeUuid>,
    ApiJson(request): ApiJson<UpdateRecipe>,
) -> ApiResult<(), CreateOrUpdateRecipeErrors> {
    let mut tx = Database::global().start_transaction().await?;

    let mut recipe = Recipe::query_by_uuid(&mut tx, recipe_uuid)
        .await?
        .ok_or(ApiError::bad_request("Invalid recipe uuid"))?;

    let mut errors = FormErrors::<CreateOrUpdateRecipeErrors>::new();
    let name = if request.name != *recipe.name {
        let name = RecipeName::new(&mut tx, request.name).await?;
        if name.is_none() {
            errors.name_already_exists = true;
        }
        name
    } else {
        None
    };
    let servings = match Servings::new(request.servings) {
        Ok(servings) => Some(servings),
        Err(ServingsError::Range) => {
            errors.invalid_servings = true;
            None
        }
    };
    let ingredients = ingredient_params(request.ingredients, &mut errors);
    errors.check()?;

    recipe
        .update(
            &mut tx,
            RecipeUpdateParams {
                name,
                description: Some(request.description),
                servings,
                ingredients: Some(ingredients),
                steps: Some(step_params(request.steps)),
                tags: Some(request.tags),
            },
        )
        .await?;

    tx.commit().await?;
    Ok(())
}

/// Deletes a recipe by its UUID.
#[delete("/{recipe_uuid}")]
pub async fn delete_recipe(Path(recipe_uuid): Path<RecipeUuid>) -> ApiResult<()> {
    let mut tx = Database::global().start_transaction().await?;

    let recipe = Recipe::query_by_uuid(&mut tx, recipe_uuid)
        .await?
        .ok_or(ApiError::bad_request("Invalid recipe uuid"))?;

    recipe.delete(&mut tx).await?;
    tx.commit().await?;
    Ok(())
}

/// Checks the amounts of the ingredients and reports every invalid one in `errors`
fn ingredient_params(
    ingredients: Vec<FullIngredient>,
    errors: &mut FormErrors<CreateOrUpdateRecipeErrors>,
) -> Vec<RecipeIngredientInsertParams> {
    let mut params = Vec::with_capacity(ingredients.len());
    for (index, i) in ingredients.into_iter().enumerate() {
        let (Ok(amount), Ok(upper_amount)) = (
            i.amount.map(Amount::new).transpose(),
            i.upper_amount.map(Amount::new).transpose(),
        ) else {
            errors.invalid_amount.push(index);
            continue;
        };

        match (amount, upper_amount) {
            (None, Some(_)) => errors.invalid_range.push(index),
            (Some(amount), Some(upper_amount)) if upper_amount <= amount => {
                errors.invalid_range.push(index)
            }
            _ => {}
        }
        if amount.is_none() && i.unit.is_some() {
            errors.unit_without_amount.push(index);
        }

        params.push(RecipeIngredientInsertParams {
            name: i.name,
            amount,
            upper_amount,
            unit: i.unit,
        });
    }
    params
}

fn step_params(steps: Vec<Step>) -> Vec<RecipeStepInsertParams> {
    steps
        .into_iter()
        .map(|s| RecipeStepInsertParams {
            step: s.step,
            index: s.index,
        })
        .collect()
}
