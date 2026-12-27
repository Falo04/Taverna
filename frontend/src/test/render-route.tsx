import { Route as AppRoute } from "@/routes/_app.tsx";
import { routeTree } from "@/routeTree.gen.ts";
import { renderRouteTree } from "@/test/render-app.tsx";
import type { ThemeController } from "@/theme.ts";

const loadLayout = AppRoute.lazyFn;

/**
 * The options of {@link renderRoute}
 */
type RenderRouteOptions = {
    /** Put the page in the app's frame with the sidebar and header, which is left out by default */
    layout?: boolean;
    /** The theme in the router context */
    theme?: ThemeController;
};

/**
 * Render the app's own page at `path`, see {@link renderRouteTree}
 *
 * @param path the page to open
 * @param options what to render around the page
 */
export function renderRoute(path: string, options: RenderRouteOptions = {}) {
    AppRoute.lazyFn = options.layout ? loadLayout : undefined;
    return renderRouteTree(routeTree, path, options.theme);
}
