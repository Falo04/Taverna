import React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronRightIcon, CookingPotIcon, HeartIcon, PlusIcon, SearchIcon, SearchXIcon, TagIcon } from "lucide-react";
import HeadingLayout from "@/components/layouts/heading-layout";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
} from "@/components/ui/combobox.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Subheading } from "@/components/ui/heading.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Separator } from "@/components/ui/separator.tsx";
import { Toggle } from "@/components/ui/toggle.tsx";
import { Text } from "@/components/ui/text.tsx";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item.tsx";
import { GreyedOut } from "@/components/greyed-out.tsx";
import { PlateCover } from "@/components/plate-cover.tsx";
import { type SimpleTag, useGetAllRecipes, useGetAllTags } from "@/api/generated/endpoints";
import { filterRecipes, NO_FILTER, parseRecipeListSearch, type RecipeFilter } from "@/utils/recipe-filter.ts";
import { TAG_DOT } from "@/utils/tag-dot.ts";
import { cn } from "@/utils/utils.ts";

/**
 * The recipe list: every recipe as a card with its plate cover, name and a dot per tag, narrowed by the search and tag
 * filters in the URL. The tags are a combobox on phones and a row of chips from `md` up; filters and favourites that
 * come later are greyed out.
 */
function RecipeList() {
    const [t] = useTranslation("recipe");
    const [tg] = useTranslation();
    const navigate = useNavigate();

    const filter = Route.useSearch();

    const { data: recipes = [] } = useGetAllRecipes({ query: { select: (res) => res.list } });
    const { data: tags = [] } = useGetAllTags({ query: { select: (res) => res.list } });

    const result = filterRecipes(recipes, filter);

    const [search, setSearch] = React.useState(filter.search ?? "");
    const sentSearch = React.useRef(search);
    React.useEffect(() => {
        const next = filter.search ?? "";
        if (next !== sentSearch.current) {
            sentSearch.current = next;
            setSearch(next);
        }
    }, [filter.search]);

    const chosenIds = filter.tags ?? [];
    const chosenTags = tags.filter((tag) => chosenIds.includes(tag.uuid));
    const singleTag = filter.tags?.length === 1 ? tags.find((tag) => tag.uuid === filter.tags?.[0]) : undefined;
    const filtering = filter.search !== undefined || filter.tags !== undefined;

    const setFilter = (next: RecipeFilter) =>
        navigate({ to: "/app/recipes", search: parseRecipeListSearch(next), replace: true });

    return (
        <HeadingLayout
            breadcrumbs={
                singleTag
                    ? [{ label: tg("menu.recipes"), link: { to: "/app/recipes" } }, { label: singleTag.name }]
                    : [{ label: tg("menu.recipes") }]
            }
            heading={t("heading.overview-title")}
            headingChildren={
                <Text className={"tabular-nums"}>
                    {t("label.count-of-total", { count: result.recipes.length, total: recipes.length })}
                </Text>
            }
        >
            {recipes.length === 0 ? (
                <Empty className={"border"}>
                    <EmptyHeader>
                        <EmptyMedia variant={"icon"}>
                            <CookingPotIcon />
                        </EmptyMedia>
                        <EmptyTitle>{t("heading.no-recipes")}</EmptyTitle>
                        <EmptyDescription>{t("description.no-recipes")}</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Link to={"/app/recipes/create"} className={buttonVariants()}>
                            <PlusIcon />
                            {t("button.create")}
                        </Link>
                    </EmptyContent>
                </Empty>
            ) : (
                <div className={"flex flex-col gap-4"}>
                    <div className={"flex flex-col gap-3"}>
                        <div className={"relative"}>
                            <SearchIcon
                                className={
                                    "text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                                }
                            />
                            <Input
                                type={"search"}
                                value={search}
                                placeholder={t("label.search-recipes")}
                                aria-label={t("label.search-recipes")}
                                className={"bg-card h-11 ps-9 shadow-xs"}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    sentSearch.current = event.target.value;
                                    setFilter({ ...filter, search: event.target.value });
                                }}
                            />
                        </div>

                        <div
                            role={"group"}
                            aria-label={t("accessibility.filters")}
                            className={"flex items-center gap-2 md:flex-wrap"}
                        >
                            <div className={"min-w-0 flex-1 md:hidden"}>
                                <Combobox
                                    multiple
                                    items={tags}
                                    value={chosenTags}
                                    onValueChange={(next) =>
                                        setFilter({ ...filter, tags: next.map((tag) => tag.uuid) })
                                    }
                                    itemToStringLabel={(tag: SimpleTag) => tag.name}
                                    isItemEqualToValue={(a: SimpleTag, b: SimpleTag) => a.uuid === b.uuid}
                                >
                                    <ComboboxTrigger aria-label={t("accessibility.filter-by-tag")} className={"h-11"}>
                                        <TagIcon className={"text-muted-foreground size-4 shrink-0"} />
                                        <span className={"truncate"}>
                                            {chosenTags.length === 0
                                                ? t("label.all-tags")
                                                : chosenTags.map((tag) => tag.name).join(", ")}
                                        </span>
                                    </ComboboxTrigger>
                                    <ComboboxContent>
                                        <ComboboxInput
                                            placeholder={t("label.search-tags")}
                                            aria-label={t("label.search-tags")}
                                        />
                                        <ComboboxEmpty>{tg("label.nothing-found")}</ComboboxEmpty>
                                        <ComboboxList>
                                            {(tag: SimpleTag) => (
                                                <ComboboxItem key={tag.uuid} value={tag}>
                                                    <span
                                                        aria-hidden
                                                        className={cn("size-2 rounded-full", TAG_DOT[tag.color])}
                                                    />
                                                    <span className={"truncate"}>{tag.name}</span>
                                                </ComboboxItem>
                                            )}
                                        </ComboboxList>
                                    </ComboboxContent>
                                </Combobox>
                            </div>
                            <div className={"hidden md:contents"}>
                                <Toggle
                                    variant={"chip"}
                                    size={"chip"}
                                    pressed={chosenIds.length === 0}
                                    onPressedChange={() => setFilter({ ...filter, tags: [] })}
                                >
                                    {t("button.all")}
                                </Toggle>
                                {tags.map((tag) => (
                                    <Toggle
                                        key={tag.uuid}
                                        variant={"chip"}
                                        size={"chip"}
                                        pressed={chosenIds.includes(tag.uuid)}
                                        onPressedChange={() =>
                                            setFilter({
                                                ...filter,
                                                tags: chosenIds.includes(tag.uuid)
                                                    ? chosenIds.filter((uuid) => uuid !== tag.uuid)
                                                    : [...chosenIds, tag.uuid],
                                            })
                                        }
                                    >
                                        <span aria-hidden className={cn("size-2 rounded-full", TAG_DOT[tag.color])} />
                                        {tag.name}
                                    </Toggle>
                                ))}
                            </div>
                            {chosenIds.length > 0 && (
                                <Button
                                    variant={"ghost"}
                                    className={"rounded-full text-[13px]"}
                                    onClick={() => setFilter(NO_FILTER)}
                                >
                                    {t("button.reset-all")}
                                </Button>
                            )}
                        </div>

                        <div className={"flex flex-wrap items-center gap-2"}>
                            <GreyedOut>
                                <Toggle variant={"chip"} size={"chip"}>
                                    <HeartIcon className={"size-3.5"} />
                                    {t("button.favourites")}
                                </Toggle>
                            </GreyedOut>
                            <Separator orientation={"vertical"} className={"my-1.5 hidden md:block"} />
                            {[t("button.max-30-min"), t("button.max-1-h")].map((label) => (
                                <GreyedOut key={label}>
                                    <Toggle variant={"chip"} size={"chip"}>
                                        {label}
                                    </Toggle>
                                </GreyedOut>
                            ))}
                            <Separator orientation={"vertical"} className={"my-1.5 hidden md:block"} />
                            {[t("button.easy"), t("button.medium"), t("button.hard")].map((label) => (
                                <GreyedOut key={label}>
                                    <Toggle variant={"chip"} size={"chip"}>
                                        {label}
                                    </Toggle>
                                </GreyedOut>
                            ))}
                        </div>
                    </div>
                    {!filtering && (
                        <GreyedOut className={"mt-2 flex w-full"}>
                            <Item
                                variant={"outline"}
                                className={"bg-card w-full rounded-2xl p-3"}
                                render={<button type={"button"} />}
                            >
                                <ItemMedia variant={"image"} className={"size-16 rounded-lg"}>
                                    <PlateCover className={"size-16"} />
                                </ItemMedia>
                                <ItemContent>
                                    <ItemDescription className={"text-xs"}>{t("label.not-sure")}</ItemDescription>
                                    <ItemTitle className={"text-base"}>{t("label.get-an-idea")}</ItemTitle>
                                </ItemContent>
                                <ItemActions>
                                    <ChevronRightIcon className={"text-muted-foreground size-[18px]"} />
                                </ItemActions>
                            </Item>
                        </GreyedOut>
                    )}
                    {!filtering && <Subheading className={"mt-4"}>{t("heading.all-recipes")}</Subheading>}
                    {result.recipes.length === 0 ? (
                        <Empty className={"border"}>
                            <EmptyHeader>
                                <EmptyMedia variant={"icon"}>
                                    <SearchXIcon />
                                </EmptyMedia>
                                <EmptyTitle>{t("heading.no-matches")}</EmptyTitle>
                                <EmptyDescription>{t("description.no-matches")}</EmptyDescription>
                            </EmptyHeader>
                            <EmptyContent>
                                <Button variant={"outline"} onClick={() => setFilter(NO_FILTER)}>
                                    {t("button.reset-filters")}
                                </Button>
                            </EmptyContent>
                        </Empty>
                    ) : (
                        <ul className={"grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4"}>
                            {result.recipes.map((recipe) => (
                                <li key={recipe.uuid} className={"relative"}>
                                    <Link
                                        to={"/app/recipes/$recipeId"}
                                        params={{ recipeId: recipe.uuid }}
                                        className={
                                            "group block rounded-2xl outline-none active:scale-[0.985] motion-safe:transition-transform"
                                        }
                                    >
                                        <PlateCover
                                            className={
                                                "group-focus-visible:ring-ring aspect-[4/3] w-full rounded-2xl group-focus-visible:ring-2"
                                            }
                                        />
                                        <div className={"mt-2 flex items-center gap-3 px-0.5"}>
                                            <span
                                                className={
                                                    "text-foreground min-w-0 flex-1 truncate text-sm font-medium"
                                                }
                                            >
                                                {recipe.name}
                                            </span>
                                            {recipe.tags.length > 0 && (
                                                <span className={"flex shrink-0 gap-1"}>
                                                    {recipe.tags.map((tag) => (
                                                        <span
                                                            key={tag.uuid}
                                                            role={"img"}
                                                            aria-label={tag.name}
                                                            title={tag.name}
                                                            className={cn("size-2 rounded-full", TAG_DOT[tag.color])}
                                                        />
                                                    ))}
                                                </span>
                                            )}
                                        </div>
                                    </Link>
                                    <GreyedOut className={"absolute top-2 right-2"}>
                                        <Button
                                            variant={"outline"}
                                            size={"icon"}
                                            aria-label={t("accessibility.add-favourite")}
                                            className={"bg-card/90 rounded-full backdrop-blur"}
                                        >
                                            <HeartIcon />
                                        </Button>
                                    </GreyedOut>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </HeadingLayout>
    );
}

export const Route = createFileRoute("/_app/app/recipes/")({
    component: RecipeList,
    validateSearch: parseRecipeListSearch,
});
