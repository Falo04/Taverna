import React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Trans, useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
    ArrowLeftIcon,
    CalendarPlusIcon,
    CameraIcon,
    CheckCheckIcon,
    ChefHatIcon,
    HeartIcon,
    PencilIcon,
    ShoppingCartIcon,
    StarIcon,
    Trash2Icon,
    XIcon,
} from "lucide-react";
import { useDeleteRecipe, useGetRecipe } from "@/api/generated/endpoints.ts";
import { isApiError } from "@/api/error.ts";
import { GreyedOut } from "@/components/greyed-out.tsx";
import { PlateCover } from "@/components/plate-cover.tsx";
import { usePageHeader } from "@/components/shell/use-page-header.ts";
import { Button, buttonVariants } from "@/components/ui/button.tsx";
import { Card } from "@/components/ui/card.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Heading, Subheading } from "@/components/ui/heading.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Text } from "@/components/ui/text.tsx";
import { formatAmount, UNIT_LABEL_KEY } from "@/utils/amount.ts";
import { TAG_DOT } from "@/utils/tag-dot.ts";
import { cn } from "@/utils/utils.ts";

/**
 * The recipe page for the kitchen: cover with Back, Edit and Delete, whose confirmation takes the buttons' place, then
 * tags, name, description, author (with the source and the edited date) and servings, and the recipe ingredients next to the steps. Features that come later are
 * greyed out. An unknown recipe leads back to the recipe list.
 */
function RecipeDetail() {
    const [t, i18n] = useTranslation("recipe");
    const [tg] = useTranslation();
    const navigate = useNavigate();
    const { recipeId } = Route.useParams();
    const { data: recipe, error } = useGetRecipe(recipeId, {
        query: {
            throwOnError: (error) => !isApiError(error) || error.status >= 500,
        },
    });
    const deleteRecipe = useDeleteRecipe();
    const [confirmDelete, setConfirmDelete] = React.useState(false);

    React.useEffect(() => {
        if (error) void navigate({ to: "/app/recipes" });
    }, [error, navigate]);

    usePageHeader([
        { label: tg("menu.recipes"), link: { to: "/app/recipes", search: {} } },
        ...(recipe ? [{ label: recipe.name }] : []),
    ]);

    if (!recipe) {
        return (
            <div className={"flex h-full items-center justify-center"}>
                <Spinner />
            </div>
        );
    }

    const steps = [...recipe.steps].sort((a, b) => a.index - b.index);

    return (
        <div className={"mx-auto w-full max-w-5xl"}>
            <div className={"relative"}>
                <PlateCover className={"h-56 rounded-2xl sm:h-72"} />
                <Link
                    to={"/app/recipes"}
                    search={{}}
                    aria-label={tg("accessibility.back")}
                    className={cn(
                        buttonVariants({ variant: "outline", size: "icon-lg" }),
                        "bg-background/80 absolute top-3 left-3 size-10 rounded-full backdrop-blur-md",
                    )}
                >
                    <ArrowLeftIcon className={"size-[18px]"} />
                </Link>
                <div className={"absolute top-3 right-3 flex gap-2"}>
                    {confirmDelete ? (
                        <>
                            <Button
                                variant={"outline"}
                                size={"icon-lg"}
                                aria-label={tg("button.cancel")}
                                className={"bg-background/80 size-10 rounded-full backdrop-blur-md"}
                                onClick={() => setConfirmDelete(false)}
                            >
                                <XIcon className={"size-[18px]"} />
                            </Button>
                            <Button
                                variant={"outline"}
                                className={
                                    "bg-background/80 text-destructive hover:text-destructive h-10 rounded-full px-4 backdrop-blur-md"
                                }
                                disabled={deleteRecipe.isPending}
                                onClick={() =>
                                    deleteRecipe.mutate(
                                        { recipeUuid: recipe.uuid },
                                        {
                                            onSuccess: async () => {
                                                toast.success(t("toast.deleted-success"));
                                                await navigate({ to: "/app/recipes" });
                                            },
                                        },
                                    )
                                }
                            >
                                <Trash2Icon />
                                {tg("button.delete-confirm")}
                            </Button>
                        </>
                    ) : (
                        <>
                            <GreyedOut>
                                <Button
                                    variant={"outline"}
                                    size={"icon-lg"}
                                    aria-label={t("accessibility.favourite")}
                                    className={"bg-background/80 size-10 rounded-full backdrop-blur-md"}
                                >
                                    <HeartIcon className={"size-[18px]"} />
                                </Button>
                            </GreyedOut>
                            <Link
                                to={"/app/recipes/$recipeId/update"}
                                params={{ recipeId: recipe.uuid }}
                                aria-label={t("button.edit")}
                                className={cn(
                                    buttonVariants({ variant: "outline", size: "icon-lg" }),
                                    "bg-background/80 size-10 rounded-full backdrop-blur-md",
                                )}
                            >
                                <PencilIcon className={"size-[18px]"} />
                            </Link>
                            <Button
                                variant={"outline"}
                                size={"icon-lg"}
                                aria-label={tg("button.delete")}
                                className={"bg-background/80 size-10 rounded-full backdrop-blur-md"}
                                onClick={() => setConfirmDelete(true)}
                            >
                                <Trash2Icon className={"size-[18px]"} />
                            </Button>
                        </>
                    )}
                </div>
                <GreyedOut className={"absolute right-3 bottom-3"}>
                    <Button variant={"outline"} className={"bg-background/80 gap-2 px-3 text-[12px] backdrop-blur-md"}>
                        <CameraIcon />
                        {t("button.change-photo")}
                    </Button>
                </GreyedOut>
            </div>

            <div className={"mt-4"}>
                {recipe.tags.length > 0 && (
                    <div className={"flex flex-wrap gap-x-4 gap-y-1 text-[13px]"}>
                        {recipe.tags.map((tag) => (
                            <Link
                                key={tag.uuid}
                                to={"/app/recipes"}
                                search={{ tags: [tag.uuid] }}
                                className={"text-muted-foreground hover:text-foreground flex items-center gap-2"}
                            >
                                <span className={cn("size-2 rounded-full", TAG_DOT[tag.color])} />
                                {tag.name}
                            </Link>
                        ))}
                    </div>
                )}
                <Heading className={"mt-2 text-[32px] leading-[1.15] font-medium"}>{recipe.name}</Heading>
                {recipe.description && <Text className={"mt-2 max-w-xl text-[15px]"}>{recipe.description}</Text>}
                <Text className={"mt-1 text-[13px]"}>
                    {t("label.author", { name: recipe.user.name })}
                    {recipe.source_url && (
                        <>
                            {" · "}
                            <Trans
                                t={t}
                                i18nKey={"label.imported-from"}
                                values={{ site: new URL(recipe.source_url).hostname.replace(/^www\./, "") }}
                                components={{
                                    site: (
                                        <a
                                            href={recipe.source_url}
                                            target={"_blank"}
                                            rel={"noreferrer"}
                                            className={"hover:text-foreground underline underline-offset-4"}
                                        />
                                    ),
                                }}
                            />
                        </>
                    )}
                    {recipe.edited_at &&
                        ` · ${t("label.edited", {
                            date: new Intl.DateTimeFormat(i18n.resolvedLanguage === "en" ? "en-GB" : i18n.language, {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                            }).format(new Date(recipe.edited_at)),
                        })}`}
                </Text>
                <GreyedOut className={"mt-2"}>
                    <div
                        aria-label={t("accessibility.rating")}
                        className={"flex flex-wrap items-center gap-x-3 gap-y-1"}
                    >
                        <span className={"flex gap-1"}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <StarIcon key={star} className={"text-muted-foreground/40 size-[18px]"} />
                            ))}
                        </span>
                        <span className={"text-muted-foreground text-[13px]"}>{`${t("label.last-cooked")} –`}</span>
                    </div>
                </GreyedOut>

                <Card
                    className={
                        "bg-border mt-6 grid w-full grid-cols-2 gap-px rounded-2xl py-0 shadow-xs sm:grid-cols-4"
                    }
                >
                    {[
                        { label: t("label.prep") },
                        { label: t("label.cook") },
                        { label: t("label.servings"), value: recipe.servings },
                        { label: t("label.difficulty") },
                    ].map(({ label, value }) => {
                        const stat = (
                            <div className={"w-full px-4 py-3"}>
                                <div className={"text-muted-foreground text-[12px]"}>{label}</div>
                                <div className={"mt-1 text-[17px] font-medium tabular-nums"}>{value ?? "–"}</div>
                            </div>
                        );
                        return (
                            <div key={label} className={"bg-card"}>
                                {value === undefined ? <GreyedOut className={"flex w-full"}>{stat}</GreyedOut> : stat}
                            </div>
                        );
                    })}
                </Card>

                <div className={"mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"}>
                    <GreyedOut className={"col-span-2 flex sm:col-span-1"}>
                        <Button className={"h-12 w-full gap-2 text-base"}>
                            <ChefHatIcon className={"size-[18px]"} />
                            {t("button.start-cooking")}
                        </Button>
                    </GreyedOut>
                    {(
                        [
                            [CalendarPlusIcon, t("button.plan"), "flex"],
                            [ShoppingCartIcon, t("button.shopping-list"), "flex"],
                            [CheckCheckIcon, t("button.cooked-this"), "col-span-2 flex sm:col-span-1"],
                        ] as const
                    ).map(([Icon, label, cell]) => (
                        <GreyedOut key={label} className={cell}>
                            <Button variant={"outline"} className={"bg-card h-12 w-full gap-2 text-[13px]"}>
                                <Icon />
                                {label}
                            </Button>
                        </GreyedOut>
                    ))}
                </div>
            </div>

            <div className={"mt-6 grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start"}>
                <section aria-labelledby={`${recipe.uuid}-ingredients`} className={"lg:sticky lg:top-8"}>
                    <div className={"mb-3 flex items-baseline justify-between"}>
                        <Subheading id={`${recipe.uuid}-ingredients`}>{t("heading.ingredients")}</Subheading>
                        <GreyedOut>
                            <span className={"text-muted-foreground text-[12px] tabular-nums"}>
                                {`0/${recipe.ingredients.length}`}
                            </span>
                        </GreyedOut>
                    </div>
                    {recipe.ingredients.length === 0 ? (
                        <Text>{tg("label.none")}</Text>
                    ) : (
                        <Card className={"rounded-2xl px-5 py-2 text-base shadow-xs"}>
                            <ul className={"divide-y"}>
                                {recipe.ingredients.map((ingredient, idx) => (
                                    <li key={idx} className={"flex min-h-11 items-center gap-3"}>
                                        <GreyedOut>
                                            <Checkbox
                                                aria-label={t("accessibility.have-ingredient", {
                                                    name: ingredient.name,
                                                })}
                                                className={"size-5 rounded-md"}
                                            />
                                        </GreyedOut>
                                        <span className={"flex-1"}>{ingredient.name}</span>
                                        {ingredient.amount != null && (
                                            <span className={"text-[14px] tabular-nums"}>
                                                {formatAmount(
                                                    ingredient.amount,
                                                    ingredient.upper_amount,
                                                    i18n.language,
                                                )}
                                                <span
                                                    className={
                                                        "text-muted-foreground ml-1 inline-block w-20 text-[13px]"
                                                    }
                                                >
                                                    {ingredient.unit &&
                                                        ` ${t(UNIT_LABEL_KEY[ingredient.unit], { count: ingredient.upper_amount ?? ingredient.amount })}`}
                                                </span>
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}
                </section>

                <section aria-labelledby={`${recipe.uuid}-steps`}>
                    <Subheading id={`${recipe.uuid}-steps`} className={"mb-3"}>
                        {t("heading.steps")}
                    </Subheading>
                    {steps.length === 0 ? (
                        <Text>{tg("label.none")}</Text>
                    ) : (
                        <ol className={"space-y-2"}>
                            {steps.map((step, idx) => (
                                <li key={step.uuid ?? idx}>
                                    <Card className={"flex-row gap-4 rounded-2xl p-5 text-base shadow-xs"}>
                                        <span
                                            className={
                                                "text-primary w-5 shrink-0 font-serif text-[20px] leading-[24px] font-medium tabular-nums"
                                            }
                                        >
                                            {idx + 1}
                                        </span>
                                        <span className={"text-[15px] leading-[24px]"}>{step.step}</span>
                                    </Card>
                                </li>
                            ))}
                        </ol>
                    )}
                </section>
            </div>
        </div>
    );
}

export const Route = createFileRoute("/_app/app/recipes/$recipeId/_recipes/")({
    component: RecipeDetail,
});
