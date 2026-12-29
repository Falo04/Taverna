// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import type { FullRecipe, SimpleTag } from "@/api/generated/endpoints.ts";
import { renderApp } from "@/test/render-app.tsx";
import { RecipeForm } from "./recipe-form.tsx";

const PASTA: FullRecipe = {
    uuid: "recipe-pasta",
    name: "Pasta",
    description: "Quick dinner",
    servings: 2,
    created_at: "2027-01-01T12:00:00Z",
    ingredients: [{ uuid: "ing-1", name: "Spaghetti", amount: 200, unit: "Gram" }],
    steps: [{ uuid: "step-1", index: 0, step: "Boil water" }],
    tags: [],
    user: { uuid: "user-1", name: "Ada Lovelace", email: "ada@example.org" },
};

beforeEach(() => {
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    Element.prototype.scrollIntoView = () => {};
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

/**
 * Answer every endpoint: listing returns `tags`, a POST or PUT returns `written`
 *
 * @param tags the tags that exist
 * @param written the body of a create or update
 * @returns the stubbed fetch
 */
function stubApi(tags: Array<SimpleTag>, written: unknown = { uuid: "created" }) {
    const fetch = vi.fn(async (_url: string, init?: RequestInit) =>
        Response.json(init?.method === "POST" || init?.method === "PUT" ? written : { list: tags }),
    );
    vi.stubGlobal("fetch", fetch);
    return fetch;
}

/** Fill in the fields a new recipe needs */
async function fillValidRecipe() {
    fireEvent.change(await screen.findByRole("textbox", { name: "Name" }), { target: { value: "Pasta" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Description" }), { target: { value: "Quick dinner" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Servings" }), { target: { value: "4" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Ingredient Name" }), { target: { value: "Salt" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Amount" }), { target: { value: "1" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Step" }), { target: { value: "Cook" } });
}

describe("RecipeForm", () => {
    it("shows general information, ingredients and steps on one page", async () => {
        stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        expect(await screen.findByRole("textbox", { name: "Name" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Add Ingredient" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Add Step" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    });

    it("focuses the name of a newly added recipe ingredient", async () => {
        stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        fireEvent.click(await screen.findByRole("button", { name: "Add Ingredient" }));

        const names = screen.getAllByRole("textbox", { name: "Ingredient Name" });
        expect(names).toHaveLength(2);
        expect(document.activeElement).toBe(names[1]);
    });

    it("removes an ingredient row", async () => {
        stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        fireEvent.click(await screen.findByRole("button", { name: "Add Ingredient" }));
        fireEvent.click(screen.getAllByRole("button", { name: "Remove ingredient" })[0]);

        expect(screen.getAllByRole("textbox", { name: "Ingredient Name" })).toHaveLength(1);
    });

    it("focuses a newly added step and removes one", async () => {
        stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        fireEvent.click(await screen.findByRole("button", { name: "Add Step" }));

        const steps = screen.getAllByRole("textbox", { name: "Step" });
        expect(steps).toHaveLength(2);
        expect(document.activeElement).toBe(steps[1]);

        fireEvent.click(screen.getAllByRole("button", { name: "Remove step" })[1]);
        expect(screen.getAllByRole("textbox", { name: "Step" })).toHaveLength(1);
    });

    it("starts new rows without a unit and offers every unit of the backend, translated", async () => {
        stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        const unit = (await screen.findByRole("combobox", { name: "Unit" })) as HTMLSelectElement;
        expect(unit.value).toBe("");
        expect(Array.from(unit.options).map((option) => [option.value, option.text])).toEqual([
            ["", "Unit"],
            ["Cup", "cup"],
            ["Gram", "g"],
            ["Kilogram", "kg"],
            ["Liter", "l"],
            ["Milliliter", "ml"],
            ["Tablespoon", "tbsp"],
            ["Teaspoon", "tsp"],
            ["Pinch", "pinch"],
            ["Clove", "clove"],
            ["Can", "can"],
            ["Pack", "pack"],
            ["Sprig", "sprig"],
            ["Stalk", "stalk"],
            ["Bunch", "bunch"],
        ]);

        fireEvent.change(screen.getByRole("textbox", { name: "Amount" }), { target: { value: "2" } });
        expect(unit.options[1].text).toBe("cups");
    });

    it.each([
        ["", null, null, ""],
        ["6", 6, null, ""],
        ["0,5", 0.5, null, "Teaspoon"],
        ["1 1/2", 1.5, null, "Cup"],
        ["½", 0.5, null, "Cup"],
        ["4-5", 4, 5, "Tablespoon"],
    ])("saves the amount %j as numbers", async (text, amount, upperAmount, unit) => {
        const fetch = stubApi([], { uuid: "recipe-new" });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        fireEvent.change(screen.getByRole("textbox", { name: "Amount" }), { target: { value: text } });
        fireEvent.change(screen.getByRole("combobox", { name: "Unit" }), { target: { value: unit } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-new"));
        const [, init] = fetch.mock.calls.find(([, init]) => init?.method === "POST")!;
        expect(JSON.parse(init!.body as string).ingredients).toEqual([
            { name: "Salt", amount, upper_amount: upperAmount, unit: unit || null },
        ]);
    });

    it("marks an amount it can't read and doesn't save", async () => {
        const fetch = stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        await fillValidRecipe();
        const amount = screen.getByRole("textbox", { name: "Amount" });
        fireEvent.change(amount, { target: { value: "1 " } });
        expect(screen.queryByText("Enter an amount like 2, 0.5, 1/2 or 2-3")).toBeNull();
        fireEvent.change(amount, { target: { value: "a bit" } });
        fireEvent.blur(amount);

        expect(await screen.findByText("Enter an amount like 2, 0.5, 1/2 or 2-3")).toBeTruthy();
        expect(amount.getAttribute("aria-invalid")).toBe("true");
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toHaveProperty("disabled", false));
        expect(fetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    });

    it("clears the amount error while it is corrected, so Enter saves", async () => {
        stubApi([], { uuid: "recipe-new" });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        const amount = screen.getByRole("textbox", { name: "Amount" });
        fireEvent.change(amount, { target: { value: "a bit" } });
        fireEvent.blur(amount);
        expect(await screen.findByText("Enter an amount like 2, 0.5, 1/2 or 2-3")).toBeTruthy();

        fireEvent.change(amount, { target: { value: "2" } });
        await waitFor(() => expect(screen.queryByText("Enter an amount like 2, 0.5, 1/2 or 2-3")).toBeNull());
        fireEvent.submit(amount.closest("form")!);

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-new"));
    });

    it("needs an amount for a unit", async () => {
        const fetch = stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        await fillValidRecipe();
        fireEvent.change(screen.getByRole("textbox", { name: "Amount" }), { target: { value: "" } });
        fireEvent.change(screen.getByRole("combobox", { name: "Unit" }), { target: { value: "Pinch" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("A unit needs an amount")).toBeTruthy();
        expect(fetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    });

    it("sends the stored amount back unchanged when it wasn't touched", async () => {
        const fetch = stubApi([], {});
        const navigate = vi.fn();
        renderApp(
            <RecipeForm
                formData={{
                    ...PASTA,
                    ingredients: [
                        { uuid: "ing-1", name: "Flour", amount: 1 / 3, upper_amount: null, unit: "Cup" },
                        { uuid: "ing-2", name: "Soy sauce", amount: 4, upper_amount: 5, unit: "Tablespoon" },
                        { uuid: "ing-3", name: "Salt", amount: null, upper_amount: null, unit: null },
                        { uuid: "ing-4", name: "Yeast", amount: 1.001, upper_amount: 1.004, unit: "Gram" },
                    ],
                }}
                navigate={navigate}
            />,
        );

        const amounts = (await screen.findAllByRole("textbox", { name: "Amount" })) as Array<HTMLInputElement>;
        expect(amounts.map((amount) => amount.value)).toEqual(["0.33", "4–5", "", "1"]);
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-pasta"));
        const [, init] = fetch.mock.calls.find(([, init]) => init?.method === "PUT")!;
        expect(JSON.parse(init!.body as string).ingredients).toEqual([
            { uuid: "ing-1", name: "Flour", amount: 1 / 3, upper_amount: null, unit: "Cup" },
            { uuid: "ing-2", name: "Soy sauce", amount: 4, upper_amount: 5, unit: "Tablespoon" },
            { uuid: "ing-3", name: "Salt", amount: null, upper_amount: null, unit: null },
            { uuid: "ing-4", name: "Yeast", amount: 1.001, upper_amount: 1.004, unit: "Gram" },
        ]);
    });

    it("shows what is missing when saving fails validation", async () => {
        const fetch = stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        fireEvent.click(await screen.findByRole("button", { name: "Save" }));

        expect(await screen.findByText("A name is required for the recipe")).toBeTruthy();
        expect(fetch).not.toHaveBeenCalledWith("/api/frontend/v1/recipes", expect.objectContaining({ method: "POST" }));
    });

    it("starts without servings and needs them", async () => {
        const fetch = stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        const servings = (await screen.findByRole("textbox", { name: "Servings" })) as HTMLInputElement;
        expect(servings.value).toBe("");
        await fillValidRecipe();
        fireEvent.change(servings, { target: { value: "" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("Servings: a whole number from 1 to 999")).toBeTruthy();
        expect(servings.getAttribute("aria-invalid")).toBe("true");
        expect(fetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    });

    it("marks missing servings on the first save, also when another field is marked already", async () => {
        const fetch = stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        await fillValidRecipe();
        fireEvent.change(screen.getByRole("textbox", { name: "Servings" }), { target: { value: "" } });
        fireEvent.change(screen.getByRole("textbox", { name: "Step" }), { target: { value: "a".repeat(2049) } });
        expect(await screen.findByText("Too long by about 1 character")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("Servings: a whole number from 1 to 999")).toBeTruthy();
        expect(screen.getByText("Too long by about 1 character")).toBeTruthy();
        expect(fetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    });

    it.each(["0", "1000", "2.5", "-1", "four"])("marks %j servings and doesn't save", async (text) => {
        const fetch = stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        await fillValidRecipe();
        const servings = screen.getByRole("textbox", { name: "Servings" });
        fireEvent.change(servings, { target: { value: text } });

        expect(await screen.findByText("Servings: a whole number from 1 to 999")).toBeTruthy();
        expect(servings.getAttribute("aria-invalid")).toBe("true");
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toHaveProperty("disabled", false));
        expect(fetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    });

    it.each(["1", "999"])("saves %s servings", async (text) => {
        const fetch = stubApi([], { uuid: "recipe-new" });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        fireEvent.change(screen.getByRole("textbox", { name: "Servings" }), { target: { value: text } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-new"));
        const [, init] = fetch.mock.calls.find(([, init]) => init?.method === "POST")!;
        expect(JSON.parse(init!.body as string).servings).toBe(Number(text));
    });

    it("marks servings the server rejects", async () => {
        stubApi([], { result: "Err", error: { name_already_exists: false, invalid_servings: true } });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("Servings: a whole number from 1 to 999")).toBeTruthy();
        expect(navigate).not.toHaveBeenCalled();
    });

    it("saves an empty description", async () => {
        const fetch = stubApi([], { uuid: "recipe-new" });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        fireEvent.change(screen.getByRole("textbox", { name: "Description" }), { target: { value: "" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-new"));
        const [, init] = fetch.mock.calls.find(([, init]) => init?.method === "POST")!;
        expect(JSON.parse(init!.body as string).description).toBe("");
    });

    it.each([
        ["Name", 255],
        ["Description", 1024],
        ["Ingredient Name", 255],
        ["Step", 2048],
    ])("marks a text over the limit of %s in bytes, uncut, and doesn't save", async (label, maxBytes) => {
        const fetch = stubApi([], { uuid: "recipe-new" });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        const input = screen.getByRole("textbox", { name: label }) as HTMLInputElement;
        const tooLong = "a".repeat(maxBytes - 2) + "üü";
        fireEvent.change(input, { target: { value: tooLong } });

        expect(await screen.findByText("Too long by about 1 character")).toBeTruthy();
        expect(input.getAttribute("aria-invalid")).toBe("true");
        expect(input.value).toBe(tooLong);
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toHaveProperty("disabled", false));
        expect(fetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);

        fireEvent.change(input, { target: { value: tooLong + "abc" } });
        expect(await screen.findByText("Too long by about 4 characters")).toBeTruthy();

        fireEvent.change(input, { target: { value: "a".repeat(maxBytes - 2) + "ü" } });
        await waitFor(() => expect(screen.queryByText(/Too long/)).toBeNull());
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-new"));
    });

    it("shows where an imported recipe comes from, not editable and not sent", async () => {
        const fetch = stubApi([], {});
        const navigate = vi.fn();
        renderApp(
            <RecipeForm
                formData={{ ...PASTA, source_url: "https://www.chefkoch.de/rezepte/1/Pasta.html" }}
                navigate={navigate}
            />,
        );

        const source = await screen.findByText("Imported from chefkoch.de");
        expect(source.querySelector("input, a")).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-pasta"));
        const [, init] = fetch.mock.calls.find(([, init]) => init?.method === "PUT")!;
        expect(JSON.parse(init!.body as string)).not.toHaveProperty("source_url");
    });

    it("shows no source for a recipe written by hand", async () => {
        stubApi([]);
        renderApp(<RecipeForm formData={PASTA} navigate={() => {}} />);

        await screen.findByRole("textbox", { name: "Name" });
        expect(screen.queryByText(/Imported from/)).toBeNull();
    });

    it("creates a recipe and goes to it", async () => {
        const fetch = stubApi([], { uuid: "recipe-new" });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-new"));
        const [, init] = fetch.mock.calls.find(([, init]) => init?.method === "POST")!;
        expect(JSON.parse(init!.body as string)).toMatchObject({
            name: "Pasta",
            description: "Quick dinner",
            servings: 4,
            ingredients: [{ name: "Salt", amount: 1, upper_amount: null, unit: null }],
            steps: [{ index: 0, step: "Cook" }],
            tags: [],
        });
    });

    it("tells that a recipe with the name exists already", async () => {
        stubApi([], { result: "Err", error: { name_already_exists: true } });
        const navigate = vi.fn();
        renderApp(<RecipeForm navigate={navigate} />);

        await fillValidRecipe();
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("A recipe with this name already exists")).toBeTruthy();
        expect(navigate).not.toHaveBeenCalled();
    });

    it("updates an existing recipe", async () => {
        const fetch = stubApi([], {});
        const navigate = vi.fn();
        renderApp(<RecipeForm formData={PASTA} navigate={navigate} />);

        const name = await screen.findByRole("textbox", { name: "Name" });
        expect((name as HTMLInputElement).value).toBe("Pasta");
        fireEvent.change(name, { target: { value: "Pasta al limone" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(navigate).toHaveBeenCalledWith("recipe-pasta"));
        const [url, init] = fetch.mock.calls.find(([, init]) => init?.method === "PUT")!;
        expect(url).toBe("/api/frontend/v1/recipes/recipe-pasta");
        expect(JSON.parse(init!.body as string)).toMatchObject({ name: "Pasta al limone", servings: 2 });
    });

    it("cancels a new recipe to the recipe list and an edit to the recipe, without saving", async () => {
        const fetch = stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);
        expect((await screen.findByRole("link", { name: "Cancel" })).getAttribute("href")).toBe("/app/recipes");

        cleanup();
        renderApp(<RecipeForm formData={PASTA} navigate={() => {}} />);
        fireEvent.click(await screen.findByRole("link", { name: "Cancel" }));

        expect(screen.getByRole("link", { name: "Cancel" }).getAttribute("href")).toBe("/app/recipes/recipe-pasta");
        expect(fetch.mock.calls.some(([, init]) => init?.method === "POST" || init?.method === "PUT")).toBe(false);
    });

    it("selects and deselects existing tags", async () => {
        stubApi([{ uuid: "tag-vegan", name: "Vegan", color: "Green" }]);
        renderApp(<RecipeForm navigate={() => {}} />);

        const vegan = await screen.findByRole("button", { name: "Vegan" });
        expect(vegan.getAttribute("aria-pressed")).toBe("false");
        fireEvent.click(vegan);
        expect(vegan.getAttribute("aria-pressed")).toBe("true");
        fireEvent.click(vegan);
        expect(vegan.getAttribute("aria-pressed")).toBe("false");
    });

    it("creates a tag inline and selects it", async () => {
        const fetch = stubApi([{ uuid: "tag-vegan", name: "Vegan", color: "Green" }], { uuid: "tag-spicy" });
        renderApp(<RecipeForm navigate={() => {}} />);

        fireEvent.click(await screen.findByRole("button", { name: "New tag" }));
        fireEvent.change(screen.getByRole("textbox", { name: "Tag name" }), { target: { value: "Spicy" } });
        fireEvent.click(screen.getByRole("radio", { name: "Red" }));
        fireEvent.click(screen.getByRole("button", { name: "Create tag" }));

        await waitFor(() =>
            expect(fetch).toHaveBeenCalledWith(
                "/api/frontend/v1/tags",
                expect.objectContaining({ method: "POST", body: JSON.stringify({ name: "Spicy", color: "Red" }) }),
            ),
        );
        expect((await screen.findByRole("button", { name: "Spicy" })).getAttribute("aria-pressed")).toBe("true");
        expect(screen.queryByRole("textbox", { name: "Tag name" })).toBeNull();
    });

    it("does not create a tag whose name exists already", async () => {
        stubApi([{ uuid: "tag-vegan", name: "Vegan", color: "Green" }]);
        renderApp(<RecipeForm navigate={() => {}} />);

        await screen.findByRole("button", { name: "Vegan" });
        fireEvent.click(screen.getByRole("button", { name: "New tag" }));
        fireEvent.change(screen.getByRole("textbox", { name: "Tag name" }), { target: { value: "vegan" } });

        expect(screen.getByText("A tag with this name already exists")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Create tag" })).toHaveProperty("disabled", true);
    });

    it("greys out importing, the photo, times and difficulty", async () => {
        stubApi([]);
        renderApp(<RecipeForm navigate={() => {}} />);

        await screen.findByRole("textbox", { name: "Name" });
        for (const name of ["Import from link", "Add a photo", "Prep min", "Cook min", "Easy"]) {
            expect(
                (screen.queryByText(name) ?? screen.getByPlaceholderText(name)).closest("[aria-disabled=true]"),
                name,
            ).toBeTruthy();
        }
    });
});
