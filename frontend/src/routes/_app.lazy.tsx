import React from "react";
import {
    createLazyFileRoute,
    Link,
    Outlet,
    useNavigate,
    useRouteContext,
    useRouterState,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
    BookOpenIcon,
    ChevronRightIcon,
    MenuIcon,
    MonitorIcon,
    MoonIcon,
    PlusIcon,
    SearchIcon,
    SunIcon,
    UserIcon,
} from "lucide-react";
import { useGetAllRecipes, useGetAllTags, useGetMe } from "@/api/generated/endpoints";
import WS from "@/api/websockets";
import { AppSidebar } from "@/components/shell/app-sidebar.tsx";
import { APP_NAV, isNavActive } from "@/components/shell/app-nav.ts";
import { type BreadcrumbEntry, PageHeaderContext } from "@/components/shell/use-page-header.ts";
import {
    Autocomplete,
    AutocompleteCollection,
    AutocompleteContent,
    AutocompleteEmpty,
    AutocompleteGroup,
    AutocompleteGroupLabel,
    AutocompleteInput,
    AutocompleteItem,
    AutocompleteList,
} from "@/components/ui/autocomplete.tsx";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb.tsx";
import { buttonVariants } from "@/components/ui/button.tsx";
import { Kbd } from "@/components/ui/kbd.tsx";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Text } from "@/components/ui/text.tsx";
import { TAG_DOT } from "@/utils/tag-dot.ts";
import { cn } from "@/utils/utils.ts";

/** One entry of the quick search */
type QuickSearchEntry = {
    /** Stable key of the entry */
    id: string;
    /** The text shown and searched */
    label: string;
    /** The icon or tag dot before the label */
    icon: React.ReactNode;
    /** What choosing the entry does */
    run: () => void;
};

/**
 * The frame of every page in the app: waits for the logged-in account and keeps the websocket open while it is there
 *
 * Tablet and desktop (`md`) always show the full sidebar and put the page on a raised panel whose header row holds
 * the breadcrumb and the quick search. Phones get a slim top bar with the menu, the page title and a new recipe
 * button. Pages set their breadcrumb with `usePageHeader`.
 *
 * The quick search is focused with Ctrl+K or Cmd+K: a list below it jumps to a page or runs a command, and once
 * something is typed also finds recipes and tags.
 */
function AppLayout() {
    const [tg] = useTranslation();
    const { data: account } = useGetMe();

    React.useEffect(() => {
        if (!account) return;

        WS.connect();
        return () => WS.disconnect();
    }, [account?.uuid]);

    const [pageBreadcrumbs, setPageBreadcrumbs] = React.useState<Array<BreadcrumbEntry>>([]);
    const pathname = useRouterState({ select: (state) => state.location.pathname });

    const section = APP_NAV.find((entry) => entry.to !== undefined && isNavActive(pathname, entry.to));
    const breadcrumbs = pageBreadcrumbs.length > 0 ? pageBreadcrumbs : section ? [{ label: tg(section.label) }] : [];

    const navigate = useNavigate();
    const { theme } = useRouteContext({ from: "__root__" });
    const { data: recipes = [] } = useGetAllRecipes({ query: { select: (res) => res.list } });
    const { data: tags = [] } = useGetAllTags({ query: { select: (res) => res.list } });

    const [open, setOpen] = React.useState(false);
    const [search, setSearch] = React.useState("");
    const inputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey)
                return;
            event.preventDefault();
            inputRef.current?.focus();
            inputRef.current?.select();
            if (document.activeElement === inputRef.current) setOpen(true);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const groups: Array<{ label: string; items: Array<QuickSearchEntry> }> = [
        {
            label: tg("heading.pages"),
            items: [
                ...APP_NAV.filter((entry) => entry.to !== undefined).map(({ id, label, Icon, to }) => ({
                    id,
                    label: tg(label),
                    icon: <Icon />,
                    run: () => void navigate({ to }),
                })),
                {
                    id: "account",
                    label: tg("label.account"),
                    icon: <UserIcon />,
                    run: () => void navigate({ to: "/app/account" }),
                },
            ],
        },
        {
            label: tg("heading.commands"),
            items: [
                {
                    id: "new-recipe",
                    label: tg("button.new-recipe"),
                    icon: <PlusIcon />,
                    run: () => void navigate({ to: "/app/recipes/create" }),
                },
                {
                    id: "theme-light",
                    label: tg("button.theme-light"),
                    icon: <SunIcon />,
                    run: () => theme.setChoice("light"),
                },
                {
                    id: "theme-dark",
                    label: tg("button.theme-dark"),
                    icon: <MoonIcon />,
                    run: () => theme.setChoice("dark"),
                },
                {
                    id: "theme-system",
                    label: tg("button.theme-system"),
                    icon: <MonitorIcon />,
                    run: () => theme.setChoice("system"),
                },
            ],
        },
    ];
    if (search.trim() !== "") {
        groups.push(
            {
                label: tg("menu.recipes"),
                items: recipes.map((recipe) => ({
                    id: recipe.uuid,
                    label: recipe.name,
                    icon: <BookOpenIcon />,
                    run: () => void navigate({ to: "/app/recipes/$recipeId", params: { recipeId: recipe.uuid } }),
                })),
            },
            {
                label: tg("menu.tags"),
                items: tags.map((tag) => ({
                    id: tag.uuid,
                    label: tag.name,
                    icon: (
                        <span className={"grid size-4 place-items-center"}>
                            <span className={cn("size-2 rounded-full", TAG_DOT[tag.color])} />
                        </span>
                    ),
                    run: () => void navigate({ to: "/app/recipes", search: { tags: [tag.uuid] } }),
                })),
            },
        );
    }

    if (!account) {
        return (
            <div className={"flex h-screen items-center justify-center"}>
                <Spinner />
            </div>
        );
    }

    return (
        <PageHeaderContext.Provider value={setPageBreadcrumbs}>
            <SidebarProvider open>
                <AppSidebar />
                <SidebarInset render={<div />} className={"min-h-[calc(100dvh-1rem)]"}>
                    <header
                        className={
                            "bg-sidebar/85 sticky top-0 z-20 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-2 px-2 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden"
                        }
                    >
                        <SidebarTrigger
                            aria-label={tg("accessibility.open-menu")}
                            size={"icon-lg"}
                            className={"hover:bg-sidebar-accent size-10 rounded-full"}
                        >
                            <MenuIcon className={"size-5"} />
                        </SidebarTrigger>
                        <Text
                            className={
                                "text-foreground flex-1 truncate text-center font-serif text-[17px] font-medium sm:text-[17px]"
                            }
                        >
                            {breadcrumbs.at(-1)?.label}
                        </Text>
                        <Link
                            to={"/app/recipes/create"}
                            aria-label={tg("button.new-recipe")}
                            className={cn(buttonVariants({ size: "icon-lg" }), "size-10 rounded-full")}
                        >
                            <PlusIcon className={"size-5"} />
                        </Link>
                    </header>
                    <div className={"hidden h-14 items-center gap-2 border-b px-6 md:flex"}>
                        <Breadcrumb className={"min-w-0"}>
                            <BreadcrumbList className={"flex-nowrap"}>
                                {breadcrumbs.map((entry, idx) => (
                                    <React.Fragment key={idx}>
                                        {idx > 0 && (
                                            <BreadcrumbSeparator className={"[&>svg]:size-4"}>
                                                <ChevronRightIcon />
                                            </BreadcrumbSeparator>
                                        )}
                                        <BreadcrumbItem className={"min-w-0"}>
                                            {idx === breadcrumbs.length - 1 || entry.link === undefined ? (
                                                <BreadcrumbPage className={"truncate font-medium"}>
                                                    {entry.label}
                                                </BreadcrumbPage>
                                            ) : (
                                                <BreadcrumbLink
                                                    className={"truncate"}
                                                    render={<Link {...entry.link} />}
                                                >
                                                    {entry.label}
                                                </BreadcrumbLink>
                                            )}
                                        </BreadcrumbItem>
                                    </React.Fragment>
                                ))}
                            </BreadcrumbList>
                        </Breadcrumb>
                        <Autocomplete
                            items={groups}
                            itemToStringValue={(entry: QuickSearchEntry) => entry.label}
                            value={search}
                            onValueChange={(next, details) => setSearch(details.reason === "item-press" ? "" : next)}
                            open={open}
                            onOpenChange={setOpen}
                            openOnInputClick
                            autoHighlight={"always"}
                        >
                            <div className={"relative ml-auto w-56 shrink-0 lg:w-72"}>
                                <SearchIcon
                                    className={
                                        "text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                                    }
                                />
                                <AutocompleteInput
                                    ref={inputRef}
                                    placeholder={tg("label.quick-search")}
                                    aria-label={tg("label.quick-search")}
                                    aria-keyshortcuts={"Control+K Meta+K"}
                                    className={"ps-9 pe-16 text-[13px]"}
                                />
                                <Kbd className={"absolute top-1/2 right-2 -translate-y-1/2"}>
                                    {/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘ K" : "Ctrl K"}
                                </Kbd>
                            </div>
                            <AutocompleteContent>
                                <AutocompleteEmpty>{tg("label.nothing-found")}</AutocompleteEmpty>
                                <AutocompleteList>
                                    {(group: (typeof groups)[number]) => (
                                        <AutocompleteGroup key={group.label} items={group.items}>
                                            <AutocompleteGroupLabel>{group.label}</AutocompleteGroupLabel>
                                            <AutocompleteCollection>
                                                {(entry: QuickSearchEntry) => (
                                                    <AutocompleteItem
                                                        key={entry.id}
                                                        value={entry}
                                                        onClick={() => {
                                                            entry.run();
                                                            inputRef.current?.blur();
                                                        }}
                                                    >
                                                        {entry.icon}
                                                        <span className={"truncate"}>{entry.label}</span>
                                                    </AutocompleteItem>
                                                )}
                                            </AutocompleteCollection>
                                        </AutocompleteGroup>
                                    )}
                                </AutocompleteList>
                            </AutocompleteContent>
                        </Autocomplete>
                    </div>
                    <main className={"px-4 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:p-8"}>
                        <React.Suspense>
                            <Outlet />
                        </React.Suspense>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        </PageHeaderContext.Provider>
    );
}

export const Route = createLazyFileRoute("/_app")({
    component: AppLayout,
});
