/**
 * PROTOTYPE, throwaway: answers the API with hardcoded data so the import prototype runs without the webserver
 *
 * @returns {import("vite").Plugin} the plugin
 */
export function prototypeApi() {
    const tags = [
        ["Quick", "Amber"],
        ["Vegetarian", "Green"],
        ["Asian", "Red"],
        ["Baking", "Violet"],
    ].map(([name, color], i) => ({ uuid: `t${i}`, name, color }));
    const user = { uuid: "u1", name: "Demo", email: "demo@example.org" };
    const recipes = ["Lasagne", "Pancakes", "Tomato soup"].map((name, i) => ({
        uuid: `r${i}`, name, description: "", tags: [tags[i]], user, ingredients: [], steps: [],
    }));
    const answers = {
        "/users/me": user,
        "/recipes/all": { list: recipes },
        "/tags/all": { list: tags },
        "/ingredients/all": { list: [] },
    };
    return {
        name: "prototype-api",
        configureServer(server) {
            server.middlewares.use("/api/frontend/v1", (req, res) => {
                const path = req.url.split("?")[0];
                const body = answers[path] ?? recipes.find((r) => path === `/recipes/${r.uuid}`) ?? {};
                res.setHeader("content-type", "application/json");
                res.end(JSON.stringify(body));
            });
        },
    };
}
