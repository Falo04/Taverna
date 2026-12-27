import { createFileRoute, useNavigate } from "@tanstack/react-router";
import React from "react";
import { RecipeForm } from "@/components/recipe-form";
import { useGetRecipe } from "@/api/generated/endpoints";
import { isApiError } from "@/api/error.ts";
import { Spinner } from "@/components/ui/spinner.tsx";

/**
 * The page to edit a recipe; an unknown recipe leads back to the recipe list
 */
export function UpdateRecipe() {
    const { recipeId } = Route.useParams();
    const navigate = useNavigate();
    const { data: recipe, error } = useGetRecipe(recipeId, {
        query: { throwOnError: (error) => !isApiError(error) || error.status >= 500 },
    });
    const isUnknown = error !== null && recipe === undefined;

    React.useEffect(() => {
        if (isUnknown) void navigate({ to: "/app/recipes" });
    }, [isUnknown, navigate]);

    if (!recipe) {
        return (
            <div className={"flex h-full items-center justify-center"}>
                <Spinner />
            </div>
        );
    }

    return (
        <RecipeForm
            formData={recipe}
            navigate={(uuid) => navigate({ to: "/app/recipes/$recipeId", params: { recipeId: uuid } })}
        />
    );
}

export const Route = createFileRoute("/_app/app/recipes/$recipeId/_recipes/update")({
    component: UpdateRecipe,
});
