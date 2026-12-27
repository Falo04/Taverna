// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { getGetMeQueryKey } from "@/api/generated/endpoints.ts";
import { TEST_ACCOUNT } from "@/test/render-app.tsx";
import { renderRoute } from "@/test/render-route.tsx";
import { startTheme } from "@/theme.ts";

afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
});

/** A theme running on a fresh root element, with the system asking for a light theme */
function lightSystemTheme() {
    const root = document.createElement("html");
    const darkQuery = { matches: false, addEventListener: () => {} } as unknown as MediaQueryList;
    return { root, theme: startTheme({ storage: localStorage, darkQuery, root }) };
}

describe("AccountPage", () => {
    it("shows the logged-in user's name and email", async () => {
        renderRoute("/app/account", { theme: lightSystemTheme().theme });

        expect(await screen.findByText(TEST_ACCOUNT.name)).toBeTruthy();
        expect(screen.getByText(TEST_ACCOUNT.email)).toBeTruthy();
    });

    it("switches the theme as soon as an appearance is picked", async () => {
        const { root, theme } = lightSystemTheme();
        renderRoute("/app/account", { theme });

        expect((await screen.findByRole("button", { name: "System" })).getAttribute("aria-pressed")).toBe("true");

        fireEvent.click(screen.getByRole("button", { name: "Dark" }));

        expect(root.classList.contains("dark")).toBe(true);
        expect(localStorage.getItem("theme")).toBe("dark");
        expect(screen.getByRole("button", { name: "Dark" }).getAttribute("aria-pressed")).toBe("true");
    });

    it("switches the language as soon as one is picked", async () => {
        const { i18n } = renderRoute("/app/account", { theme: lightSystemTheme().theme });

        fireEvent.click(await screen.findByRole("button", { name: "Deutsch" }));

        expect(i18n.language).toBe("de");
    });

    it("has nothing to save", async () => {
        renderRoute("/app/account", { theme: lightSystemTheme().theme });

        await screen.findByText(TEST_ACCOUNT.name);
        expect(screen.queryByRole("button", { name: /save|update/i })).toBeNull();
    });

    it("links to the library pages", async () => {
        renderRoute("/app/account", { theme: lightSystemTheme().theme });

        expect((await screen.findByRole("link", { name: "Tags" })).getAttribute("href")).toBe("/app/tags");
    });

    it("shows single sign-on as connected", async () => {
        renderRoute("/app/account", { theme: lightSystemTheme().theme });

        expect(await screen.findByText("Single sign-on")).toBeTruthy();
        expect(screen.getByText("Connected")).toBeTruthy();
    });

    it("greys out editing the profile, the password and the text size", async () => {
        renderRoute("/app/account", { theme: lightSystemTheme().theme });

        for (const name of ["Edit", /Password/, /Text size/]) {
            expect((await screen.findByRole("button", { name })).getAttribute("aria-disabled")).toBe("true");
        }
        fireEvent.click(screen.getByRole("button", { name: /Password/ }));
        expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("signs out, forgets every cached query and ends on the login page", async () => {
        const fetch = vi.fn(async (url: string) => new Response("", { status: url.endsWith("/logout") ? 200 : 401 }));
        vi.stubGlobal("fetch", fetch);
        const { router, queryClient } = renderRoute("/app/account", { theme: lightSystemTheme().theme });

        fireEvent.click(await screen.findByRole("button", { name: "Sign out" }));

        await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
        expect(fetch).toHaveBeenCalledWith("/api/frontend/v1/oidc/logout", expect.objectContaining({ method: "POST" }));
        expect(queryClient.getQueryData(getGetMeQueryKey())).toBeUndefined();
    });
});
