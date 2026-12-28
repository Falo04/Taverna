// PROTOTYPE: three variants of the recipe import, switchable via `?variant=A|B|C`, on the existing create page.
import { createFileRoute, type SearchSchemaInput } from "@tanstack/react-router";
import { SCENARIOS, type Scenario } from "@/components/prototype-import/draft.ts";
import { PrototypeSwitcher, VARIANTS, type Variant } from "@/components/prototype-import/switcher.tsx";
import { VariantA } from "@/components/prototype-import/variant-a.tsx";
import { VariantB } from "@/components/prototype-import/variant-b.tsx";
import { VariantC } from "@/components/prototype-import/variant-c.tsx";

/**
 * The create page, with the import variants of the prototype
 */
export function CreateRecipe() {
    const { variant, scenario } = Route.useSearch();
    const Shown = { A: VariantA, B: VariantB, C: VariantC }[variant];
    return (
        <>
            <Shown key={`${variant}-${scenario}`} scenario={scenario} />
            <div className={"h-28"} />
            <PrototypeSwitcher />
        </>
    );
}

export const Route = createFileRoute("/_app/app/recipes/create")({
    validateSearch: (
        search: { variant?: unknown; scenario?: unknown } & SearchSchemaInput,
    ): { variant: Variant; scenario: Scenario } => ({
        variant: String(search.variant) in VARIANTS ? (search.variant as Variant) : "A",
        scenario: String(search.scenario) in SCENARIOS ? (search.scenario as Scenario) : "typical",
    }),
    component: CreateRecipe,
});
