// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import HeadingLayout from "./heading-layout.tsx";
import { PageHeaderContext } from "@/components/shell/use-page-header.ts";
import { renderApp } from "@/test/render-app.tsx";

beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("HeadingLayout on a top-level page", () => {
    it("shows the title as the page heading", async () => {
        renderApp(<HeadingLayout heading={"Recipes"} />);

        expect(await screen.findByRole("heading", { level: 1, name: "Recipes" })).toBeTruthy();
    });

    it("has no back link", async () => {
        renderApp(<HeadingLayout heading={"Recipes"} />);

        await screen.findByRole("heading", { level: 1, name: "Recipes" });
        expect(screen.queryByRole("link", { name: "Back" })).toBeNull();
    });
});

describe("HeadingLayout on a sub-page", () => {
    it("links back to the given page", async () => {
        renderApp(<HeadingLayout heading={"Pasta"} back={{ to: "/app/recipes", search: {} }} />);

        const back = await screen.findByRole("link", { name: "Back" });
        expect(back.getAttribute("href")).toBe("/app/recipes");
    });

    it("shows the title and the actions next to it", async () => {
        renderApp(
            <HeadingLayout
                heading={"Pasta"}
                back={{ to: "/app/recipes", search: {} }}
                headingChildren={<button>More</button>}
            />,
        );

        expect(await screen.findByRole("heading", { level: 1, name: "Pasta" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "More" })).toBeTruthy();
    });
});

describe("HeadingLayout in the app's frame", () => {
    it("hands its breadcrumbs to the header row", async () => {
        const setBreadcrumbs = vi.fn();
        const breadcrumbs = [
            { label: "Recipes", link: { to: "/app/recipes", search: {} } as const },
            { label: "Pasta" },
        ];
        renderApp(
            <PageHeaderContext.Provider value={setBreadcrumbs}>
                <HeadingLayout heading={"Pasta"} breadcrumbs={breadcrumbs} />
            </PageHeaderContext.Provider>,
        );

        await waitFor(() => expect(setBreadcrumbs).toHaveBeenLastCalledWith(breadcrumbs));
    });
});
