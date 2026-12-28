// PROTOTYPE, throwaway. Fake import and the in-memory form state all three variants share.
import React from "react";

export type Row = { id: number; name: string; amount: string; unit: string; raw?: string; uncertain?: boolean };
export type StepRow = { id: number; text: string };
export type Draft = {
    name: string;
    description: string;
    servings: string;
    source?: string;
    takenName?: string;
    sameSource?: string;
    rows: Array<Row>;
    steps: Array<StepRow>;
};
export type Issue = { id: string; blocking: boolean; text: string };

export const UNITS = [
    "Gram",
    "Kilogram",
    "Milliliter",
    "Liter",
    "Teaspoon",
    "Tablespoon",
    "Cup",
    "Pinch",
    "Bunch",
    "Clove",
    "Can",
    "Pack",
    "Sprig",
    "Stalk",
];

export const SCENARIOS = {
    start: "Nothing yet (try the import yourself)",
    typical: "Typical page (1 line to check)",
    messy: "Messy page (many problems)",
    clean: "Clean page (nothing to check)",
    invalid_url: "Error: invalid_url",
    page_not_found: "Error: page_not_found",
    refused_by_site: "Error: refused_by_site",
    unreachable: "Error: unreachable",
    no_recipe_found: "Error: no_recipe_found",
} as const;
export type Scenario = keyof typeof SCENARIOS;

export const ERRORS: Record<string, string> = {
    invalid_url: "This isn't a web address we can open. Copy the full address from your browser.",
    page_not_found: "There is no page at this address. Check the link for typos.",
    refused_by_site: "This website doesn't allow imports. You can still write the recipe by hand.",
    unreachable: "The website didn't answer. Try again in a moment.",
    no_recipe_found: "We couldn't find a recipe on this page. Is it the page of a single recipe?",
};

let nextId = 1;
const row = (amount: string, unit: string, name: string, raw?: string, uncertain = false): Row => ({
    id: nextId++,
    amount,
    unit,
    name,
    raw: raw ?? [amount, unit, name].filter(Boolean).join(" "),
    uncertain,
});
const steps = (...texts: Array<string>) => texts.map((text) => ({ id: nextId++, text }));
export const emptyRow = (): Row => ({ id: nextId++, name: "", amount: "", unit: "" });
export const emptyStep = (): StepRow => ({ id: nextId++, text: "" });
export const emptyDraft = (): Draft => ({
    name: "",
    description: "",
    servings: "",
    rows: [emptyRow()],
    steps: [emptyStep()],
});

const PASTA = steps(
    "Bring a large pot of salted water to the boil and cook the spaghetti until al dente.",
    "Meanwhile, fry the onion and garlic in the olive oil until soft, then add the mince and brown it all over.",
    "Stir in the tomatoes and the wine and simmer for 20 minutes. Season to taste.",
);

function imported(scenario: Scenario): Draft {
    if (scenario === "messy") {
        return {
            name: "Lasagne",
            takenName: "Lasagne",
            sameSource: "Lasagne",
            description: "The classic from the oven, with plenty of cheese.",
            servings: "",
            source: "chefkoch.de",
            rows: [
                row("500", "Gram", "Hackfleisch, gemischtes", "500 g Hackfleisch, gemischtes"),
                row("2", "", "Zwiebel", "2 Zwiebel(n)"),
                row("2", "Can", "Tomaten, gehackt (à 400 g)", "2 Dosen (à 400 g) Tomaten, gehackt", true),
                row("1.5", "Gram", "Mehl", "1.500 g Mehl", true),
                row("200", "Milliliter", "Milch", "ca. 200 ml Milch", true),
                row("", "", "Für die Sauce:", "Für die Sauce:", true),
                row("1", "Pinch", "Muskat", "Prise Muskat", true),
                row("2-3", "Tablespoon", "Olivenöl", "2-3 EL Olivenöl"),
                row("8", "", "oz Parmesan", "8 oz Parmesan", true),
                row("", "", "Salz und Pfeffer", "Salz und Pfeffer"),
            ],
            steps: [
                ...steps("Fry the mince with the onions, add the tomatoes and simmer for 30 minutes."),
                ...steps("Melt the butter, stir in the flour, then slowly add the milk. ".repeat(36).trim()),
                ...steps("Layer sauce, pasta and cheese in a dish and bake for 40 minutes at 180 °C."),
            ],
        };
    }
    return {
        name: "Spaghetti Bolognese",
        description: "A quick weeknight bolognese.",
        servings: "4",
        source: "bbcgoodfood.com",
        rows: [
            row("400", "Gram", "spaghetti", "400g spaghetti"),
            row("500", "Gram", "beef mince", "500g beef mince"),
            row("1", "", "large onion, chopped", "1 large onion, chopped"),
            row("2", "Clove", "garlic, crushed", "2 cloves garlic, crushed"),
            scenario !== "clean"
                ? row("2", "", "400g tins plum tomatoes", "2 x 400g tins plum tomatoes", true)
                : row("2", "Can", "plum tomatoes", "2 tins plum tomatoes"),
            row("150", "Milliliter", "red wine", "150ml red wine"),
            row("2", "Tablespoon", "olive oil", "2 tbsp olive oil"),
            row("", "", "salt and pepper", "salt and pepper"),
        ],
        steps: PASTA,
    };
}

/** Whether the scenario shows a finished import from the start */
export const isImported = (scenario: Scenario) => scenario !== "start" && !(scenario in ERRORS);

/** The form state plus a fake import that answers after a short wait */
export function useDraft(scenario: Scenario) {
    const [draft, setDraft] = React.useState(() => (isImported(scenario) ? imported(scenario) : emptyDraft()));
    const [url, setUrl] = React.useState(scenario === "start" ? "" : "https://www.example.com/recipe");
    const [error, setError] = React.useState<string | null>(ERRORS[scenario] ?? null);
    const [loading, setLoading] = React.useState(false);
    const patch = (next: Partial<Draft>) => setDraft((old) => ({ ...old, ...next }));
    const patchRow = (id: number, next: Partial<Row>) =>
        setDraft((old) => ({ ...old, rows: old.rows.map((r) => (r.id === id ? { ...r, ...next } : r)) }));
    const patchStep = (id: number, text: string) =>
        setDraft((old) => ({ ...old, steps: old.steps.map((s) => (s.id === id ? { ...s, text } : s)) }));

    const runImport = async () => {
        setError(null);
        setLoading(true);
        await new Promise((resolve) => setTimeout(resolve, 900));
        setLoading(false);
        if (scenario in ERRORS || url.trim() === "") {
            setError(ERRORS[scenario in ERRORS ? scenario : "invalid_url"]);
            return false;
        }
        setDraft(imported(scenario));
        return true;
    };

    const typed =
        draft.source === undefined &&
        [draft.name, draft.description, ...draft.rows.map((r) => r.name), ...draft.steps.map((s) => s.text)].some(
            (text) => text.trim() !== "",
        );

    return { draft, patch, patchRow, patchStep, setDraft, url, setUrl, error, setError, loading, runImport, typed };
}
export type DraftState = ReturnType<typeof useDraft>;

/** Everything left to look at, in page order. Blocking ones stop saving, the others are only a hint */
export function findIssues(draft: Draft): Array<Issue> {
    if (draft.source === undefined) return [];
    const issues: Array<Issue> = [];
    if (draft.name === draft.takenName)
        issues.push({ id: "name", blocking: true, text: "You already have a recipe with this name" });
    if (draft.servings === "")
        issues.push({ id: "servings", blocking: true, text: "The page doesn't say how many servings" });
    for (const r of draft.rows) if (r.uncertain) issues.push({ id: `row-${r.id}`, blocking: false, text: r.raw ?? "" });
    draft.steps.forEach((s, i) => {
        if (s.text.length > 2048)
            issues.push({
                id: `step-${s.id}`,
                blocking: true,
                text: `Step ${i + 1} is ${s.text.length - 2048} characters too long`,
            });
    });
    return issues;
}
