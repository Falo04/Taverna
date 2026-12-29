// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { type FullRecipe, getGetRecipeQueryKey } from "@/api/generated/endpoints.ts";
import { TEST_ACCOUNT } from "@/test/render-app.tsx";
import { renderRoute } from "@/test/render-route.tsx";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const PASTA: FullRecipe = {
    uuid: "11111111-1111-1111-1111-111111111111",
    name: "Pasta al pomodoro",
    description: "Quick tomato pasta",
    servings: 4,
    created_at: "2027-01-01T12:00:00Z",
    user: TEST_ACCOUNT,
    tags: [{ uuid: "22222222-2222-2222-2222-222222222222", name: "Quick", color: "Red" }],
    ingredients: [
        { uuid: "a", name: "Spaghetti", amount: 200, unit: "Gram" },
        { uuid: "b", name: "Garlic", amount: 3, unit: "Clove" },
    ],
    steps: [
        { uuid: "s2", index: 1, step: "Add the sauce" },
        { uuid: "s1", index: 0, step: "Boil the pasta" },
    ],
};

const CHEFKOCH = "https://www.chefkoch.de/rezepte/1/Pasta.html";

const PASTA_PATH = `/app/recipes/${PASTA.uuid}`;

/** Render the page of `recipe`, already loaded */
function renderRecipe(recipe: FullRecipe) {
    const app = renderRoute(`/app/recipes/${recipe.uuid}`);
    app.queryClient.setQueryData(getGetRecipeQueryKey(recipe.uuid), recipe);
    return app;
}

describe("RecipeDetail", () => {
    it("shows the tags, then the name and description, then the author", async () => {
        renderRecipe(PASTA);

        const tag = await screen.findByRole("link", { name: "Quick" });
        const name = screen.getByRole("heading", { level: 1, name: "Pasta al pomodoro" });
        const description = screen.getByText("Quick tomato pasta");
        const author = screen.getByText("by Ada Lovelace");
        expect(tag.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(name.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(description.compareDocumentPosition(author) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it.each([
        ["neither imported nor edited", null, null, "by Ada Lovelace"],
        ["imported", CHEFKOCH, null, "by Ada Lovelace · Imported from chefkoch.de"],
        ["edited", null, "2027-01-03T12:00:00Z", "by Ada Lovelace · Edited 3 Jan 2027"],
        [
            "imported and edited",
            CHEFKOCH,
            "2027-01-03T12:00:00Z",
            "by Ada Lovelace · Imported from chefkoch.de · Edited 3 Jan 2027",
        ],
    ])("shows the author line of a recipe that is %s", async (_, source_url, edited_at, line) => {
        renderRecipe({ ...PASTA, source_url, edited_at });

        const author = await screen.findByText(/^by Ada Lovelace/);
        expect(author.textContent).toBe(line);
    });

    it("links the site name to the source URL in a new tab", async () => {
        renderRecipe({ ...PASTA, source_url: CHEFKOCH });

        const site = await screen.findByRole("link", { name: "chefkoch.de" });
        expect(site.getAttribute("href")).toBe(CHEFKOCH);
        expect(site.getAttribute("target")).toBe("_blank");
    });

    it("shows the servings next to the stats that come later", async () => {
        renderRecipe(PASTA);

        const stat = (await screen.findByText("Servings")).parentElement!;
        expect(stat.textContent).toBe("Servings4");
        expect(stat.closest("[aria-disabled=true]")).toBeNull();
    });

    it("links each tag to the recipe list filtered by it", async () => {
        renderRecipe(PASTA);

        const tag = await screen.findByRole("link", { name: "Quick" });
        expect(tag.getAttribute("href")).toBe(
            `/app/recipes?tags=${encodeURIComponent(JSON.stringify(["22222222-2222-2222-2222-222222222222"]))}`,
        );
    });

    it("leads back to the recipe list and on to the edit page", async () => {
        renderRecipe(PASTA);

        expect((await screen.findByRole("link", { name: "Back" })).getAttribute("href")).toBe("/app/recipes");
        expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe(`${PASTA_PATH}/update`);
    });

    it("shows each recipe ingredient as name, amount and translated unit", async () => {
        renderRecipe({
            ...PASTA,
            ingredients: [
                { uuid: "a", name: "Spaghetti", amount: 200, unit: "Gram" },
                { uuid: "b", name: "Garlic", amount: 1, unit: "Clove" },
                { uuid: "c", name: "Chili flakes", amount: 0.5, unit: "Teaspoon" },
                { uuid: "d", name: "Soy sauce", amount: 4, upper_amount: 5, unit: "Tablespoon" },
                { uuid: "e", name: "Tomatoes", amount: 1, upper_amount: 2, unit: "Can" },
                { uuid: "f", name: "Oranges", amount: 6, upper_amount: null, unit: null },
                { uuid: "g", name: "Salt", amount: null, upper_amount: null, unit: null },
                { uuid: "h", name: "Basil", amount: 1 / 3, unit: "Bunch" },
            ],
        });

        const rows = within(await screen.findByRole("region", { name: "Ingredients" }))
            .getAllByRole("listitem")
            .map((row) => row.textContent);
        expect(rows).toEqual([
            "Spaghetti200 g",
            "Garlic1 clove",
            "Chili flakes0.5 tsp",
            "Soy sauce4–5 tbsp",
            "Tomatoes1–2 cans",
            "Oranges6",
            "Salt",
            "Basil0.33 bunches",
        ]);
    });

    it("numbers the steps in their order", async () => {
        renderRecipe(PASTA);

        const steps = within(await screen.findByRole("region", { name: "Steps" }))
            .getAllByRole("listitem")
            .map((step) => step.textContent);
        expect(steps).toEqual(["1Boil the pasta", "2Add the sauce"]);
    });

    it("says so when a recipe has no recipe ingredients or steps", async () => {
        renderRecipe({ ...PASTA, ingredients: [], steps: [] });

        expect((await screen.findAllByText("None")).length).toBe(2);
    });

    it("greys out what comes later", async () => {
        renderRecipe(PASTA);

        for (const name of ["Favourite", "Change photo", "Start cooking", "Plan", "Shopping list", "I cooked this"]) {
            expect((await screen.findByRole("button", { name })).getAttribute("aria-disabled")).toBe("true");
        }
        for (const label of ["Prep", "Cook", "Difficulty"]) {
            const stat = screen.getByText(label).parentElement!;
            expect(stat.textContent).toBe(`${label}–`);
            expect(stat.closest("[aria-disabled=true]")).not.toBeNull();
        }
        expect(screen.getByText("Last cooked –").closest("[aria-disabled=true]")).not.toBeNull();
    });

    it("greys out ticking off the ingredients you have", async () => {
        renderRecipe(PASTA);

        const ingredients = within(await screen.findByRole("region", { name: "Ingredients" }));
        for (const name of ["Have Spaghetti", "Have Garlic"]) {
            const checkbox = ingredients.getByRole("checkbox", { name });
            expect(checkbox.getAttribute("aria-disabled")).toBe("true");
            fireEvent.click(checkbox);
            expect(checkbox.getAttribute("aria-checked")).toBe("false");
        }
        expect(ingredients.getByText("0/2").closest("[aria-disabled=true]")).not.toBeNull();
    });

    it("asks for an inline confirmation before deleting, and Cancel brings the button back", async () => {
        const fetch = vi.fn(async () => new Response("", { status: 200 }));
        vi.stubGlobal("fetch", fetch);
        renderRecipe(PASTA);

        fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
        expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
        expect(screen.queryByRole("dialog")).toBeNull();

        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.queryByRole("button", { name: "Delete for good?" })).toBeNull();
        expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
        expect(fetch).not.toHaveBeenCalled();
    });

    it("deletes the recipe once confirmed and opens the recipe list", async () => {
        const fetch = vi.fn(async () => new Response("", { status: 200 }));
        vi.stubGlobal("fetch", fetch);
        const { router } = renderRecipe(PASTA);

        fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
        fireEvent.click(screen.getByRole("button", { name: "Delete for good?" }));

        await waitFor(() => expect(router.state.location.pathname).toBe("/app/recipes"));
        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining(PASTA.uuid),
            expect.objectContaining({ method: "DELETE" }),
        );
    });

    it("stays on the recipe when deleting fails", async () => {
        const fetch = vi.fn(async () => new Response("", { status: 500 }));
        vi.stubGlobal("fetch", fetch);
        const { router } = renderRecipe(PASTA);

        fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
        fireEvent.click(screen.getByRole("button", { name: "Delete for good?" }));

        await waitFor(() => expect(fetch).toHaveBeenCalled());
        expect(router.state.location.pathname).toBe(PASTA_PATH);
    });
});
