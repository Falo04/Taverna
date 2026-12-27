// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
    getGetAllRecipesQueryKey,
    getGetAllTagsQueryKey,
    type SimpleRecipeWithTags,
    type SimpleTag,
} from "@/api/generated/endpoints.ts";
import { renderRoute } from "@/test/render-route.tsx";

vi.mock("@/api/websockets", () => ({ default: { connect: () => {}, disconnect: () => {} } }));

const QUICK: SimpleTag = { uuid: "tag-quick", name: "Quick", color: "Amber" };
const PESTO: SimpleRecipeWithTags = {
    uuid: "recipe-pesto",
    name: "Pesto",
    description: "",
    ingredients: [],
    tags: [QUICK],
};

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
});

/** Render the quick search with one recipe and one tag, and return its field */
async function renderQuickSearch() {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    const app = renderRoute("/app/tags", { layout: true });
    app.queryClient.setQueryData(getGetAllRecipesQueryKey(), { list: [PESTO] });
    app.queryClient.setQueryData(getGetAllTagsQueryKey(), { list: [QUICK] });
    return { ...app, input: await screen.findByRole("combobox", { name: "Search or jump to" }) };
}

/** The labels of the entries on offer */
async function entries() {
    return (await screen.findAllByRole("option")).map((entry) => entry.textContent);
}

describe("Quick search", () => {
    it.each([{ ctrlKey: true }, { metaKey: true }])("opens on K with %o and lists pages and commands", async (key) => {
        const { input } = await renderQuickSearch();
        expect(screen.queryByRole("option")).toBeNull();

        fireEvent.keyDown(window, { key: "k", ...key });

        expect(document.activeElement).toBe(input);
        expect(await entries()).toEqual([
            "Recipes",
            "Ingredients",
            "Tags",
            "Account",
            "New recipe",
            "Use light theme",
            "Use dark theme",
            "Follow the system theme",
        ]);
    });

    it("leaves a plain K alone", async () => {
        const { input } = await renderQuickSearch();

        fireEvent.keyDown(window, { key: "k" });

        expect(document.activeElement).not.toBe(input);
    });

    it("goes to the page chosen with Enter and clears the field", async () => {
        const { input, router } = await renderQuickSearch();

        fireEvent.keyDown(window, { key: "k", ctrlKey: true });
        fireEvent.change(input, { target: { value: "ingred" } });
        await waitFor(async () => expect(await entries()).toEqual(["Ingredients"]));
        fireEvent.keyDown(input, { key: "Enter" });

        await waitFor(() => expect(router.state.location.pathname).toBe("/app/ingredients"));
        expect((input as HTMLInputElement).value).toBe("");
        await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
    });

    it("finds recipes and tags by name", async () => {
        const { input, router } = await renderQuickSearch();

        fireEvent.keyDown(window, { key: "k", ctrlKey: true });
        fireEvent.change(input, { target: { value: "pest" } });
        fireEvent.click(await screen.findByRole("option", { name: "Pesto" }));
        await waitFor(() => expect(router.state.location.pathname).toBe("/app/recipes/recipe-pesto"));

        fireEvent.keyDown(window, { key: "k", ctrlKey: true });
        fireEvent.change(input, { target: { value: "quic" } });
        fireEvent.click(await screen.findByRole("option", { name: "Quick" }));
        await waitFor(() => expect(router.state.location.search).toEqual({ tags: ["tag-quick"] }));
    });

    it("switches the theme", async () => {
        await renderQuickSearch();

        fireEvent.keyDown(window, { key: "k", ctrlKey: true });
        fireEvent.click(await screen.findByRole("option", { name: "Use dark theme" }));

        expect(localStorage.getItem("theme")).toBe("dark");
    });

    it("says when nothing matches", async () => {
        const { input } = await renderQuickSearch();

        fireEvent.keyDown(window, { key: "k", ctrlKey: true });
        fireEvent.change(input, { target: { value: "xyz" } });

        expect(await screen.findByText("Nothing found")).toBeTruthy();
    });
});
