// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
    getGetAllRecipesQueryKey,
    getGetAllTagsQueryKey,
    type SimpleRecipeWithTags,
    type SimpleTag,
} from "@/api/generated/endpoints.ts";
import { renderRoute } from "@/test/render-route.tsx";

beforeEach(() => {
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const QUICK: SimpleTag = { uuid: "t-quick", name: "Quick", color: "Amber" };
const VEGETARIAN: SimpleTag = { uuid: "t-veg", name: "Vegetarian", color: "Green" };
const PESTO: SimpleRecipeWithTags = {
    uuid: "r-pesto",
    name: "Pesto",
    description: "Green and quick",
    ingredients: [],
    tags: [QUICK, VEGETARIAN],
};

/** Open the recipe list with `search` in the URL and one recipe and two tags already loaded */
function renderList(search: string = "") {
    const app = renderRoute(`/app/recipes${search}`);
    app.queryClient.setQueryData(getGetAllRecipesQueryKey(), { list: [PESTO] });
    app.queryClient.setQueryData(getGetAllTagsQueryKey(), { list: [QUICK, VEGETARIAN] });
    return app;
}

const PASTA_AND_QUICK = `?search=pasta&tags=${encodeURIComponent(JSON.stringify([QUICK.uuid]))}`;

describe("Recipe list filters", () => {
    it("clears the search text and tags on Reset all", async () => {
        const { router } = renderList(PASTA_AND_QUICK);

        fireEvent.click(await screen.findByRole("button", { name: "Reset all" }));

        await waitFor(() => expect(router.state.location.search).toEqual({}));
        expect((screen.getByRole("searchbox", { name: "Search recipes" }) as HTMLInputElement).value).toBe("");
    });

    it("narrows the list to the search text", async () => {
        const { router } = renderList();

        fireEvent.change(await screen.findByRole("searchbox", { name: "Search recipes" }), {
            target: { value: "pasta" },
        });

        expect(await screen.findByText("No matching recipes")).toBeTruthy();
        expect(router.state.location.search).toEqual({ search: "pasta" });
    });

    it("unchooses a chosen tag through its pressed chip", async () => {
        const { router } = renderList(PASTA_AND_QUICK);

        const chip = await screen.findByRole("button", { name: "Quick" });
        expect(chip.getAttribute("aria-pressed")).toBe("true");
        fireEvent.click(chip);

        await waitFor(() => expect(router.state.location.search).toEqual({ search: "pasta" }));
    });

    it("chooses a tag through its chip and clears all tags through All", async () => {
        const { router } = renderList();

        const all = await screen.findByRole("button", { name: "All" });
        expect(all.getAttribute("aria-pressed")).toBe("true");
        fireEvent.click(screen.getByRole("button", { name: "Quick" }));
        await waitFor(() => expect(router.state.location.search).toEqual({ tags: [QUICK.uuid] }));

        fireEvent.click(screen.getByRole("button", { name: "All" }));
        await waitFor(() => expect(router.state.location.search).toEqual({}));
    });

    it("chooses and unchooses a tag through the combobox", async () => {
        const { router } = renderList();

        const trigger = await screen.findByRole("combobox", { name: "Filter by tag" });
        expect(trigger.textContent).toBe("All tags");
        fireEvent.click(trigger);
        fireEvent.click(await screen.findByRole("option", { name: "Quick" }));
        await waitFor(() => expect(router.state.location.search).toEqual({ tags: [QUICK.uuid] }));
        expect(trigger.textContent).toBe("Quick");

        fireEvent.click(await screen.findByRole("option", { name: "Quick" }));
        await waitFor(() => expect(router.state.location.search).toEqual({}));
    });

    it("offers no ingredient filter", async () => {
        renderList();

        await screen.findByRole("button", { name: "Quick" });
        expect(screen.queryByRole("button", { name: "Ingredients" })).toBeNull();
    });

    it("shows the favourites, time and difficulty chips greyed out, changing nothing", async () => {
        const { router } = renderList();

        for (const name of ["Favourites", "≤ 30 min", "≤ 1 h", "Easy", "Medium", "Hard"]) {
            const chip = await screen.findByRole("button", { name });
            expect(chip.getAttribute("aria-disabled")).toBe("true");
            fireEvent.click(chip);
        }

        expect(router.state.location.search).toEqual({});
    });
});

describe("Recipe list cards", () => {
    it("link to the recipe and name its tags by their dots, leaving the description out", async () => {
        renderList();

        const link = await screen.findByRole("link", { name: /Pesto/ });
        expect(link.getAttribute("href")).toBe("/app/recipes/r-pesto");
        expect(screen.getByRole("img", { name: "Quick" })).toBeTruthy();
        expect(screen.getByRole("img", { name: "Vegetarian" })).toBeTruthy();
        expect(screen.queryByText("Green and quick")).toBeNull();
    });

    it("show the favourite heart greyed out, outside the link, going nowhere", async () => {
        const { router } = renderList();

        const heart = await screen.findByRole("button", { name: "Add to favourites" });
        expect(heart.getAttribute("aria-disabled")).toBe("true");
        expect(heart.closest("a")).toBeNull();

        fireEvent.click(heart);

        expect(router.state.location.pathname).toBe("/app/recipes");
    });
});
