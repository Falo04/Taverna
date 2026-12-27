import { Link, useRouterState } from "@tanstack/react-router";
import { useId } from "react";
import { ChefHatIcon, PlusIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { APP_NAV, isNavActive } from "@/components/shell/app-nav.ts";
import { GreyedOut } from "@/components/greyed-out.tsx";
import { useGetAllRecipes, useGetAllTags, useGetMe } from "@/api/generated/endpoints.ts";
import { initials } from "@/utils/initials.ts";
import { filterRecipes, NO_FILTER } from "@/utils/recipe-filter.ts";
import { TAG_DOT } from "@/utils/tag-dot.ts";
import { cn } from "@/utils/utils.ts";
import { Avatar, AvatarFallback } from "@/components/ui/avatar.tsx";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar.tsx";

/**
 * The navigation of the app shell: logo, new recipe, the entries of {@link APP_NAV}, the tags and the account.
 * A fixed sidebar on tablet and desktop, a sheet on phones.
 */
export function AppSidebar() {
    const [tg] = useTranslation();
    const { setOpenMobile } = useSidebar();
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const filteredTags = useRouterState({
        select: (state) =>
            isNavActive(state.location.pathname, "/app/recipes") ? (state.location.search.tags ?? []) : [],
    });

    const { data: recipes = [] } = useGetAllRecipes({ query: { select: (res) => res.list } });
    const { data: tags = [] } = useGetAllTags({ query: { select: (res) => res.list } });
    const tagCounts = filterRecipes(recipes, NO_FILTER).tagCounts;

    const { data: account } = useGetMe();
    const onAccount = isNavActive(pathname, "/app/account");

    const libraryId = useId();
    const tagsId = useId();

    return (
        <Sidebar variant={"inset"} label={tg("accessibility.main-navigation")}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size={"lg"}
                            render={
                                <Link
                                    to={"/"}
                                    aria-label={tg("menu.app-title")}
                                    activeOptions={{ exact: true }}
                                    onClick={() => setOpenMobile(false)}
                                />
                            }
                        >
                            <ChefHatIcon className={"text-primary size-5!"} />
                            <span className={"font-serif text-xl leading-none font-medium"}>
                                {tg("menu.app-title")}
                            </span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            className={
                                "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground h-9 font-medium"
                            }
                            render={<Link to={"/app/recipes/create"} onClick={() => setOpenMobile(false)} />}
                        >
                            <PlusIcon />
                            <span>{tg("button.new-recipe")}</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <nav aria-label={tg("accessibility.main-navigation")}>
                    {(["main", "library"] as const).map((group) => (
                        <SidebarGroup key={group}>
                            {group === "library" && (
                                <SidebarGroupLabel id={libraryId}>{tg("heading.library")}</SidebarGroupLabel>
                            )}
                            <SidebarMenu aria-labelledby={group === "library" ? libraryId : undefined}>
                                {APP_NAV.filter((entry) => entry.group === group).map(({ id, label, Icon, to }) => {
                                    const isActive = to !== undefined && isNavActive(pathname, to);
                                    return (
                                        <SidebarMenuItem key={id}>
                                            {to === undefined ? (
                                                <GreyedOut className={"flex w-full"}>
                                                    <SidebarMenuButton className={"h-9 aria-disabled:opacity-100"}>
                                                        <Icon />
                                                        <span>{tg(label)}</span>
                                                    </SidebarMenuButton>
                                                </GreyedOut>
                                            ) : (
                                                <SidebarMenuButton
                                                    isActive={isActive}
                                                    className={"h-9"}
                                                    render={
                                                        <Link
                                                            to={to}
                                                            aria-current={isActive ? "page" : undefined}
                                                            onClick={() => setOpenMobile(false)}
                                                        />
                                                    }
                                                >
                                                    <Icon />
                                                    <span>{tg(label)}</span>
                                                </SidebarMenuButton>
                                            )}
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroup>
                    ))}
                </nav>

                <SidebarGroup>
                    <SidebarGroupLabel id={tagsId}>{tg("menu.tags")}</SidebarGroupLabel>
                    <SidebarMenu aria-labelledby={tagsId}>
                        {[...tags]
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map((tag) => (
                                <SidebarMenuItem key={tag.uuid}>
                                    <SidebarMenuButton
                                        isActive={filteredTags.includes(tag.uuid)}
                                        render={
                                            <Link
                                                to={"/app/recipes"}
                                                search={{ tags: [tag.uuid] }}
                                                onClick={() => setOpenMobile(false)}
                                            />
                                        }
                                    >
                                        <span className={"grid size-4 place-items-center"}>
                                            <span className={cn("size-2 rounded-full", TAG_DOT[tag.color])} />
                                        </span>
                                        <span className={"min-w-0 flex-1 truncate"}>{tag.name}</span>
                                        <span className={"text-muted-foreground text-xs tabular-nums"}>
                                            {tagCounts.get(tag.uuid) ?? 0}
                                        </span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size={"lg"}
                            isActive={onAccount}
                            render={
                                <Link
                                    to={"/app/account"}
                                    aria-current={onAccount ? "page" : undefined}
                                    onClick={() => setOpenMobile(false)}
                                />
                            }
                        >
                            <Avatar aria-hidden className={"size-8"}>
                                <AvatarFallback
                                    className={
                                        "bg-primary/10 text-primary dark:bg-primary/15 text-xs font-medium tabular-nums"
                                    }
                                >
                                    {initials(account?.name ?? "", account?.email)}
                                </AvatarFallback>
                            </Avatar>
                            <span className={"flex min-w-0 flex-col"}>
                                <span className={"truncate text-[13px] font-medium"}>{account?.name}</span>
                                <span className={"text-muted-foreground truncate text-xs"}>{account?.email}</span>
                            </span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
