//! Represents all recipe responses and requests.

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::core::re_exports::serde::Deserialize;
use galvyn::core::re_exports::serde::Serialize;
use galvyn::core::stuff::schema::SchemaDateTime;
use galvyn::rorm::fields::types::MaxStr;
use url::Url;

use crate::http::handler::ingredients::schema::FullIngredient;
use crate::http::handler::tags::schema::SimpleTag;
use crate::http::handler::users::schema::SimpleUser;
use crate::models::ingredients::IngredientUuid;
use crate::models::recipes::RecipeName;
use crate::models::recipes::RecipeUuid;
use crate::models::recipes::steps::RecipeStepUuid;
use crate::models::tags::TagUuid;

/// Represents a simple recipe with associated tags.
///
/// This struct contains information about a recipe, including its unique identifier,
/// name, description, and a list of associated tags.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SimpleRecipeWithTags {
    /// The identifier for the recipe.
    pub uuid: RecipeUuid,

    /// The name of the recipe
    pub name: RecipeName,

    /// The description of the recipe
    pub description: MaxStr<1024>,

    /// A vector of `SimpleTag` objects representing the tags associated with the recipe.
    pub tags: Vec<SimpleTag>,

    /// A list of all ingredients for this recipe
    pub ingredients: Vec<IngredientUuid>,
}

/// Represents a complete recipe with all associated details.
///
/// This struct contains information about a recipe, including its unique identifier,
/// name, description, user, tags, ingredients, and steps.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FullRecipe {
    /// The identifier for the recipe.
    pub uuid: RecipeUuid,

    /// The name of the recipe (string, maximum length 255).
    pub name: MaxStr<255>,

    /// The description of the recipe (string, maximum length 1024).
    pub description: MaxStr<1024>,

    /// The number of servings for the recipe.
    pub servings: i16,

    /// The source url of the recipe
    pub source_url: Option<Url>,

    /// An optional reference to a simple user object associated with the recipe.
    pub user: SimpleUser,

    /// A vector of `SimpleTag` objects representing the tags associated with the recipe.
    pub tags: Vec<SimpleTag>,

    /// A vector of `RecipeIngredients` objects representing
    /// the ingredients associated with the recipe.
    pub ingredients: Vec<FullIngredient>,

    /// A vector of `Steps` objects representing the steps associated with the recipe.
    pub steps: Vec<Step>,

    /// When the recipe was created
    pub created_at: SchemaDateTime,

    /// Last timestamp when the recipe was edited
    pub edited_at: Option<SchemaDateTime>,
}

/// Represents a single step in a process.
///
/// This struct will be used for Response and Request.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct Step {
    /// An optional UUID representing the step
    ///
    /// In case of a request:
    /// - if Some(uuid), the mapping must be updated because it already exists
    /// - if None, the mapping must be created
    ///
    /// In case of a response: The uuid must be set.
    pub uuid: Option<RecipeStepUuid>,

    /// The actual value of the step (string, maximum length 255).
    pub step: MaxStr<2048>,

    /// Representing the step's position in the sequence.
    pub index: i16,
}

/// Represents the request body for creating a new recipe.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct CreateRecipe {
    /// The name of the recipe
    pub name: MaxStr<255>,

    /// the description of the recipe
    pub description: MaxStr<1024>,

    /// The number of servings for the recipe.
    pub servings: i16,

    /// The source url of the recipe
    pub source_url: Option<Url>,

    /// Vector of tag Uuids.
    pub tags: Vec<TagUuid>,

    /// Vector of all `RecipeIngredients`.
    pub ingredients: Vec<FullIngredient>,

    /// Vector of all `Steps`.
    pub steps: Vec<Step>,
}

/// Represents the request body for creating a new recipe.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct UpdateRecipe {
    /// The name of the recipe
    pub name: MaxStr<255>,

    /// the description of the recipe
    pub description: MaxStr<1024>,

    /// The number of servings for the recipe.
    pub servings: i16,

    /// Vector of tag Uuids.
    pub tags: Vec<TagUuid>,

    /// Vector of all `RecipeIngredients`.
    pub ingredients: Vec<FullIngredient>,

    /// Vector of all `Steps`.
    pub steps: Vec<Step>,
}

/// Errors for create or update a recipe.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema, Default)]
pub struct CreateOrUpdateRecipeErrors {
    pub name_already_exists: bool,

    /// Indexes into `ingredients` whose amount or upper amount is not a positive, finite number
    pub invalid_amount: Vec<usize>,

    /// Indexes into `ingredients` with an upper amount but no amount,
    /// or an upper amount that is not larger than the amount
    pub invalid_range: Vec<usize>,

    /// Indexes into `ingredients` with a unit but no amount
    pub unit_without_amount: Vec<usize>,

    /// The servings value is not in the range of 1 and 999
    pub invalid_servings: bool,

    /// The source url has to https
    pub only_https: bool,

    /// The source url has to be a domain
    pub invalid_domain: bool,
}
