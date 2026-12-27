import React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { clsx } from "clsx";
import { ChevronRightIcon, PencilIcon, PlusIcon, TagIcon } from "lucide-react";
import { useGetAllRecipes, useGetAllTags } from "@/api/generated/endpoints.ts";
import HeadingLayout from "@/components/layouts/heading-layout.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { filterRecipes, NO_FILTER } from "@/utils/recipe-filter.ts";
import { TAG_DOT } from "@/utils/tag-dot.ts";
import { TagEditor } from "@/components/tag-editor.tsx";

/**
 * The Tags page: every tag with how many recipes carry it; creating, editing and deleting happen inline
 */
function TagsPage() {
    const [t] = useTranslation("tag");
    const [tg] = useTranslation();

    const { data: tags = [] } = useGetAllTags({ query: { select: (res) => res.list } });
    const { data: recipes = [] } = useGetAllRecipes({ query: { select: (res) => res.list } });

    const [editing, setEditing] = React.useState<"new" | string>();

    const sortedTags = [...tags].sort((a, b) => a.name.localeCompare(b.name));
    const recipeCounts = filterRecipes(recipes, NO_FILTER).tagCounts;

    return (
        <HeadingLayout
            breadcrumbs={[{ label: tg("menu.tags") }]}
            heading={tg("menu.tags")}
            className={"mx-auto max-w-2xl"}
            headingChildren={
                <Button className={"h-9 px-4"} onClick={() => setEditing("new")} disabled={editing === "new"}>
                    <PlusIcon />
                    {t("button.new")}
                </Button>
            }
        >
            {sortedTags.length === 0 && editing !== "new" ? (
                <Empty className={"border"}>
                    <EmptyHeader>
                        <EmptyMedia variant={"icon"}>
                            <TagIcon />
                        </EmptyMedia>
                        <EmptyTitle>{t("heading.no-tags")}</EmptyTitle>
                        <EmptyDescription>{t("description.no-tags")}</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <ul aria-label={tg("menu.tags")} className={"bg-card divide-y overflow-hidden rounded-2xl border"}>
                    {editing === "new" && (
                        <li>
                            <TagEditor onClose={() => setEditing(undefined)} />
                        </li>
                    )}
                    {sortedTags.map((tag) => (
                        <li key={tag.uuid}>
                            <div className={"flex items-center pr-2"}>
                                <Link
                                    to={"/app/recipes"}
                                    search={{ tags: [tag.uuid] }}
                                    className={
                                        "hover:bg-muted/50 focus-visible:ring-ring/50 flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 outline-none focus-visible:ring-3"
                                    }
                                >
                                    <span className={"grid w-4 shrink-0 place-items-center"}>
                                        <span className={clsx("size-2.5 rounded-full", TAG_DOT[tag.color])} />
                                    </span>
                                    <span className={"min-w-0 flex-1 truncate font-medium"}>{tag.name}</span>
                                    <span className={"text-muted-foreground shrink-0 text-[13px] tabular-nums"}>
                                        {t("label.recipe-count", { count: recipeCounts.get(tag.uuid) ?? 0 })}
                                    </span>
                                    <ChevronRightIcon aria-hidden className={"text-muted-foreground size-4 shrink-0"} />
                                </Link>
                                <Button
                                    variant={"ghost"}
                                    size={"icon"}
                                    className={"rounded-full"}
                                    aria-label={t("accessibility.edit", { name: tag.name })}
                                    aria-expanded={editing === tag.uuid}
                                    onClick={() => setEditing(editing === tag.uuid ? undefined : tag.uuid)}
                                >
                                    <PencilIcon />
                                </Button>
                            </div>
                            {editing === tag.uuid && <TagEditor tag={tag} onClose={() => setEditing(undefined)} />}
                        </li>
                    ))}
                </ul>
            )}
        </HeadingLayout>
    );
}

export const Route = createFileRoute("/_app/app/tags/")({
    component: TagsPage,
});
