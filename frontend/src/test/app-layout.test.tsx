// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import {
    getGetAllRecipesQueryKey,
    getGetAllTagsQueryKey,
    getGetRecipeQueryKey,
    type SimpleRecipeWithTags,
    type SimpleTag,
    TagColors,
} from "@/api/generated/endpoints.ts";
import { renderRoute } from "@/test/render-route.tsx";
import { TEST_ACCOUNT } from "@/test/render-app.tsx";

vi.mock("@/api/websockets", () => ({ default: { connect: () => {}, disconnect: () => {} } }));

beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
});

/** The sidebar's main navigation */
async function sidebarNav() {
    return within(await screen.findByRole("complementary")).getByRole("navigation", { name: "Main navigation" });
}

describe("AppLayout navigation", () => {
    it("lists Recipes, the greyed-out sections and the Library", async () => {
        renderRoute("/app/recipes", { layout: true });

        const entries = within(await sidebarNav()).getAllByRole("listitem");
        expect(entries.map((entry) => entry.textContent)).toEqual([
            "Recipes",
            "What to cook",
            "Meal plan",
            "Shopping list",
            "Ingredients",
            "Tags",
        ]);
    });

    it("links the sections that exist and marks the current one", async () => {
        renderRoute("/app/recipes/1234", { layout: true });

        const nav = await sidebarNav();
        const recipes = within(nav).getByRole("link", { name: "Recipes" });
        expect(recipes.getAttribute("href")).toBe("/app/recipes");
        expect(recipes.getAttribute("aria-current")).toBe("page");
        expect(within(nav).getByRole("link", { name: "Tags" }).getAttribute("aria-current")).toBeNull();
    });

    it("greys out the sections that come later, without a link", async () => {
        renderRoute("/app/recipes", { layout: true });

        const nav = await sidebarNav();
        for (const name of ["What to cook", "Meal plan", "Shopping list"]) {
            expect(within(nav).queryByRole("link", { name })).toBeNull();
            expect(within(nav).getByText(name).closest("[aria-disabled=true]")).not.toBeNull();
        }
    });
});

const VEGGIE: SimpleTag = { uuid: "tag-veggie", name: "Vegetarian", color: TagColors.Green };
const QUICK: SimpleTag = { uuid: "tag-quick", name: "Quick", color: TagColors.Orange };

/** A recipe carrying `tags` */
function recipe(name: string, tags: Array<SimpleTag>): SimpleRecipeWithTags {
    return { uuid: `recipe-${name}`, name, description: "", ingredients: [], tags } as SimpleRecipeWithTags;
}

/** Render the shell at `path` with these tags and recipes already loaded */
function renderShell(path: string, tags: Array<SimpleTag>, recipes: Array<SimpleRecipeWithTags>) {
    const app = renderRoute(path, { layout: true });
    app.queryClient.setQueryData(getGetAllTagsQueryKey(), { list: tags });
    app.queryClient.setQueryData(getGetAllRecipesQueryKey(), { list: recipes });
    return app;
}

describe("AppLayout tag list", () => {
    it("lists every tag by name with how many recipes carry it", async () => {
        renderShell(
            "/app/recipes",
            [VEGGIE, QUICK],
            [recipe("Pesto", [VEGGIE, QUICK]), recipe("Ratatouille", [VEGGIE])],
        );

        const list = within(await screen.findByRole("complementary")).getByRole("list", { name: "Tags" });
        await waitFor(() =>
            expect(
                within(list)
                    .getAllByRole("link")
                    .map((row) => row.textContent),
            ).toEqual(["Quick1", "Vegetarian2"]),
        );
    });

    it("filters the recipe list by the tag that is clicked", async () => {
        const { router } = renderShell("/app/tags", [VEGGIE], [recipe("Pesto", [VEGGIE])]);

        const list = within(await screen.findByRole("complementary")).getByRole("list", { name: "Tags" });
        fireEvent.click(await within(list).findByRole("link", { name: /^Vegetarian/ }));

        await waitFor(() => expect(router.state.location.pathname).toBe("/app/recipes"));
        expect(router.state.location.search).toEqual({ tags: ["tag-veggie"] });
    });
});

describe("AppLayout sidebar", () => {
    it("stays expanded on a tablet and when Ctrl+B is pressed", async () => {
        vi.stubGlobal("innerWidth", 800);
        renderRoute("/app/recipes", { layout: true });

        const sidebar = await screen.findByRole("complementary");
        expect(sidebar.getAttribute("data-state")).toBe("expanded");

        fireEvent.keyDown(window, { key: "b", ctrlKey: true });
        expect(sidebar.getAttribute("data-state")).toBe("expanded");
    });

    it("offers no theme button", async () => {
        renderRoute("/app/recipes", { layout: true });

        const sidebar = await screen.findByRole("complementary");
        expect(within(sidebar).queryByRole("button", { name: /Theme|Light|Dark|System/ })).toBeNull();
    });
});

/** Open the page of the recipe Pasta, already loaded */
function renderPasta() {
    const app = renderRoute("/app/recipes/1234", { layout: true });
    app.queryClient.setQueryData(getGetRecipeQueryKey("1234"), {
        uuid: "1234",
        name: "Pasta",
        description: "",
        servings: 2,
        created_at: "2027-01-01T12:00:00Z",
        user: TEST_ACCOUNT,
        tags: [],
        ingredients: [],
        steps: [],
    });
}

describe("AppLayout page header", () => {
    it("shows the breadcrumb the page sets", async () => {
        renderPasta();

        const breadcrumb = await screen.findByRole("navigation", { name: "breadcrumb" });
        await waitFor(() =>
            expect(within(breadcrumb).getByRole("link", { name: "Recipes" }).getAttribute("href")).toBe("/app/recipes"),
        );
        expect(within(breadcrumb).getByText("Pasta").getAttribute("aria-current")).toBe("page");
    });

    it("shows the last breadcrumb entry as the title of the phone's top bar", async () => {
        renderPasta();

        const topBar = await screen.findByRole("banner");
        await waitFor(() => expect(within(topBar).getByText("Pasta")).toBeTruthy());
    });

    it("shows the section's name on its own page", async () => {
        renderRoute("/app/tags", { layout: true });

        const breadcrumb = await screen.findByRole("navigation", { name: "breadcrumb" });
        expect(breadcrumb.textContent).toBe("Tags");
        expect(within(screen.getByRole("banner")).getByText("Tags")).toBeTruthy();
    });

    it("offers a new recipe in the phone's top bar", async () => {
        renderRoute("/app/tags", { layout: true });

        const topBar = await screen.findByRole("banner");
        expect(within(topBar).getByRole("link", { name: "New recipe" }).getAttribute("href")).toBe(
            "/app/recipes/create",
        );
    });
});
