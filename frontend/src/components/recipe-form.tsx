import {
    type FullIngredient,
    type FullRecipe,
    TagColors,
    Units,
    type UpdateRecipe,
    useCreateRecipe,
    useCreateTag,
    useGetAllTags,
    useUpdateRecipe,
} from "@/api/generated/endpoints";
import { isFormError } from "@/api/form.ts";
import { GreyedOut } from "@/components/greyed-out.tsx";
import { TagColorPicker } from "@/components/tag-color-picker.tsx";
import HeadingLayout from "@/components/layouts/heading-layout.tsx";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card.tsx";
import { Form } from "@/components/ui/form.tsx";
import { SectionHeading } from "@/components/ui/heading.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Toggle } from "@/components/ui/toggle.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { ErrorMessage, Text } from "@/components/ui/text.tsx";
import { formatAmount, parseAmount, UNIT_LABEL_KEY } from "@/utils/amount.ts";
import { charactersOver } from "@/utils/text-limit.ts";
import { TAG_DOT } from "@/utils/tag-dot.ts";
import { cn } from "@/utils/utils.ts";
import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { CameraIcon, ClockIcon, Link2Icon, PenLineIcon, PlusIcon, TimerIcon, UsersIcon, XIcon } from "lucide-react";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { toast } from "sonner";

/**
 * The properties for {@link RecipeForm}
 */
export type RecipeFormProps = {
    /** The recipe to update, creates a new recipe if not set */
    formData?: FullRecipe;
    /** Called with the uuid of the recipe after it was saved */
    navigate: (uuid: string) => void;
};

/**
 * The page to write a new recipe or edit one: name, description, tags, ingredients and steps on one page with
 * Save and Cancel at the bottom
 */
export function RecipeForm(props: RecipeFormProps) {
    const [t, i18n] = useTranslation("recipe");
    const [tg] = useTranslation();

    const { data: tags } = useGetAllTags();
    const createRecipe = useCreateRecipe();
    const updateRecipe = useUpdateRecipe();
    const createTag = useCreateTag();

    const [newTag, setNewTag] = React.useState<{ name: string; color: TagColors } | null>(null);

    const focusNext = React.useRef<string | null>(null);

    const form = useForm({
        canSubmitWhenInvalid: true,
        defaultValues: {
            name: props.formData?.name ?? "",
            description: props.formData?.description ?? "",
            servingsText: props.formData?.servings.toString() ?? "",
            ingredients: (props.formData?.ingredients ?? [EMPTY_INGREDIENT]).map((ingredient): IngredientRow => ({
                ...ingredient,
                amountText: formatAmount(ingredient.amount, ingredient.upper_amount, i18n.language),
            })),
            steps: props.formData?.steps ?? [{ index: 0, step: "" }],
            tags: props.formData?.tags ?? [],
        },
        validators: {
            onSubmitAsync: async ({ value }) => {
                const payload: UpdateRecipe = {
                    tags: value.tags.map((tag) => tag.uuid),
                    name: value.name,
                    description: value.description,
                    servings: Number(value.servingsText),
                    ingredients: value.ingredients
                        .filter((ingredient) => !isEmptyIngredient(ingredient))
                        .map((ingredient) => ({
                            uuid: ingredient.uuid,
                            name: ingredient.name,
                            amount: ingredient.amount ?? null,
                            upper_amount: ingredient.upper_amount ?? null,
                            unit: ingredient.unit ?? null,
                        })),
                    steps: value.steps.map((s, idx) => ({ uuid: s.uuid, index: idx, step: s.step })),
                };

                const res = props.formData
                    ? await updateRecipe.mutateAsync({ recipeUuid: props.formData.uuid, data: payload })
                    : await createRecipe.mutateAsync({ data: payload });

                if (isFormError(res)) {
                    return {
                        fields: {
                            name: res.error.name_already_exists ? t("error.name-already-exists") : undefined,
                            servingsText: res.error.invalid_servings ? t("error.servings-invalid") : undefined,
                        },
                    };
                }

                if (props.formData) {
                    toast.success(t("toast.updated-success"));
                    props.navigate(props.formData.uuid);
                } else {
                    toast.success(t("toast.created-success"));
                    props.navigate(res.uuid);
                }
            },
        },
    });

    const tooLong = (value: string, maxBytes: number) => {
        const count = charactersOver(value, maxBytes);
        return count > 0 ? t("error.too-long", { count }) : undefined;
    };

    const recipesLink = { to: "/app/recipes", search: {} } as const;
    const back = props.formData
        ? ({ to: "/app/recipes/$recipeId", params: { recipeId: props.formData.uuid } } as const)
        : recipesLink;
    const heading = props.formData ? t("heading.update") : t("heading.create");

    return (
        <Form noValidate onSubmit={form.handleSubmit} className={"space-y-0"}>
            <HeadingLayout
                className={"mx-auto max-w-2xl"}
                heading={heading}
                back={back}
                breadcrumbs={
                    props.formData
                        ? [
                              { label: tg("menu.recipes"), link: recipesLink },
                              {
                                  label: props.formData.name,
                                  link: back,
                              },
                              { label: t("button.edit") },
                          ]
                        : [{ label: tg("menu.recipes"), link: recipesLink }, { label: heading }]
                }
            >
                <ToggleGroup
                    variant={"segmented"}
                    value={["write"]}
                    aria-label={t("label.write-it")}
                    className={"grid w-full grid-cols-2"}
                >
                    <ToggleGroupItem value={"write"} className={"h-10 text-[13px]"}>
                        <PenLineIcon />
                        {t("label.write-it")}
                    </ToggleGroupItem>
                    <GreyedOut className={"flex w-full"}>
                        <ToggleGroupItem value={"import"} className={"h-10 w-full text-[13px]"}>
                            <Link2Icon />
                            {t("button.import-link")}
                        </ToggleGroupItem>
                    </GreyedOut>
                </ToggleGroup>

                {props.formData?.source_url && (
                    <Text className={"text-[13px] sm:text-[13px]"}>
                        <Trans
                            t={t}
                            i18nKey={"label.imported-from"}
                            values={{ site: new URL(props.formData.source_url).hostname.replace(/^www\./, "") }}
                            components={{ site: <React.Fragment /> }}
                        />
                    </Text>
                )}

                <div className={"flex flex-col gap-3"}>
                    <GreyedOut className={"flex w-full"}>
                        <Button
                            variant={"outline"}
                            className={
                                "text-muted-foreground h-36 w-full flex-col gap-1 rounded-2xl border-dashed text-[13px] font-normal"
                            }
                        >
                            <CameraIcon className={"size-6"} />
                            {t("button.add-photo")}
                        </Button>
                    </GreyedOut>

                    <form.Field
                        name="name"
                        validators={{
                            onSubmit: ({ value }) => (value.length === 0 ? t("error.name-required") : undefined),
                            onChange: ({ value }) => tooLong(value, 255),
                        }}
                    >
                        {(field) => (
                            <div className={"flex flex-col gap-1"}>
                                <Input
                                    value={field.state.value}
                                    onChange={(e) => field.handleChange(e.target.value)}
                                    placeholder={tg("label.name")}
                                    aria-label={tg("label.name")}
                                    aria-invalid={field.state.meta.errors.length > 0}
                                    className={"bg-card h-12 px-3 text-[15px] font-medium md:text-[15px]"}
                                />
                                <FieldErrors errors={field.state.meta.errors} />
                            </div>
                        )}
                    </form.Field>

                    <form.Field name="description" validators={{ onChange: ({ value }) => tooLong(value, 1024) }}>
                        {(field) => (
                            <div className={"flex flex-col gap-1"}>
                                <Textarea
                                    rows={3}
                                    value={field.state.value}
                                    onChange={(e) => field.handleChange(e.target.value)}
                                    placeholder={t("label.recipe-description")}
                                    aria-label={tg("accessibility.description")}
                                    aria-invalid={field.state.meta.errors.length > 0}
                                    className={"bg-card resize-none p-3"}
                                />
                                <FieldErrors errors={field.state.meta.errors} />
                            </div>
                        )}
                    </form.Field>

                    <form.Field
                        name="servingsText"
                        validators={{
                            onSubmit: ({ value }) =>
                                value.trim().length === 0 ? t("error.servings-invalid") : undefined,
                            onChange: ({ value }) =>
                                value.trim().length > 0 && !/^0*[1-9]\d{0,2}$/.test(value.trim())
                                    ? t("error.servings-invalid")
                                    : undefined,
                        }}
                    >
                        {(field) => (
                            <div className={"flex flex-col gap-1"}>
                                <div className={"grid grid-cols-3 gap-3"}>
                                    {[
                                        { Icon: TimerIcon, label: t("label.prep-min") },
                                        { Icon: ClockIcon, label: t("label.cook-min") },
                                        {
                                            Icon: UsersIcon,
                                            label: t("label.servings"),
                                            control: {
                                                value: field.state.value,
                                                onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                                                    field.handleChange(e.target.value),
                                                "aria-invalid": field.state.meta.errors.length > 0,
                                            },
                                        },
                                    ].map(({ Icon, label, control }) => {
                                        const input = (
                                            <Input
                                                {...(control ?? { readOnly: true })}
                                                inputMode={"numeric"}
                                                placeholder={label}
                                                aria-label={label}
                                                className={"bg-card h-12 ps-9 pe-1 placeholder:text-[13px]"}
                                            />
                                        );
                                        return (
                                            <div key={label} className={"relative"}>
                                                <Icon
                                                    className={
                                                        "text-muted-foreground pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2"
                                                    }
                                                />
                                                {control ? (
                                                    input
                                                ) : (
                                                    <GreyedOut className={"flex w-full"}>{input}</GreyedOut>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                                <FieldErrors errors={field.state.meta.errors} />
                            </div>
                        )}
                    </form.Field>

                    <GreyedOut className={"flex w-full"}>
                        <ToggleGroup
                            variant={"segmented"}
                            value={[t("button.easy")]}
                            aria-label={t("label.difficulty")}
                            className={"grid w-full grid-cols-3"}
                        >
                            {[t("button.easy"), t("button.medium"), t("button.hard")].map((difficulty) => (
                                <ToggleGroupItem key={difficulty} value={difficulty} className={"text-[13px]"}>
                                    {difficulty}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                    </GreyedOut>
                </div>

                <section>
                    <SectionHeading>{tg("menu.tags")}</SectionHeading>
                    <form.Field name="tags">
                        {(field) => {
                            const available = tags?.list ?? [];
                            const shownTags = [
                                ...available,
                                ...field.state.value.filter((tag) => !available.some((a) => a.uuid === tag.uuid)),
                            ];
                            const typedName = newTag?.name.trim() ?? "";
                            const nameTaken = shownTags.some(
                                (tag) => tag.name.toLowerCase() === typedName.toLowerCase(),
                            );
                            const createNewTag = async () => {
                                if (!newTag || typedName.length === 0 || nameTaken) return;
                                const res = await createTag.mutateAsync({
                                    data: { name: typedName, color: newTag.color },
                                });
                                if (isFormError(res)) {
                                    toast.error(t("error.tag-name-already-exists"));
                                    return;
                                }
                                field.handleChange([
                                    ...field.state.value,
                                    { uuid: res.uuid, name: typedName, color: newTag.color },
                                ]);
                                setNewTag(null);
                            };

                            return (
                                <div className={"flex flex-col gap-3"}>
                                    <div className={"flex flex-wrap gap-2"}>
                                        {shownTags.map((tag) => {
                                            const on = field.state.value.some((s) => s.uuid === tag.uuid);
                                            return (
                                                <Toggle
                                                    key={tag.uuid}
                                                    variant={"chip"}
                                                    size={"chip"}
                                                    pressed={on}
                                                    onPressedChange={() =>
                                                        field.handleChange(
                                                            on
                                                                ? field.state.value.filter((s) => s.uuid !== tag.uuid)
                                                                : [...field.state.value, tag],
                                                        )
                                                    }
                                                >
                                                    <span className={cn("size-2 rounded-full", TAG_DOT[tag.color])} />
                                                    {tag.name}
                                                </Toggle>
                                            );
                                        })}
                                        {newTag === null && (
                                            <Button
                                                variant={"outline"}
                                                onClick={() => setNewTag({ name: "", color: TagColors.Red })}
                                                className={
                                                    "text-muted-foreground h-8 gap-1.5 rounded-full border-dashed bg-transparent px-3 text-[13px]"
                                                }
                                            >
                                                <PlusIcon className={"size-3.5"} />
                                                {t("button.new-tag")}
                                            </Button>
                                        )}
                                    </div>
                                    {newTag !== null && (
                                        <Card className={"gap-3 rounded-2xl p-4 shadow-sm"}>
                                            <Input
                                                autoFocus
                                                value={newTag.name}
                                                onChange={(e) => setNewTag({ ...newTag, name: e.target.value })}
                                                onKeyDown={(e) => {
                                                    if (e.key !== "Enter") return;
                                                    e.preventDefault();
                                                    void createNewTag();
                                                }}
                                                placeholder={t("label.tag-name")}
                                                aria-label={t("label.tag-name")}
                                                aria-invalid={nameTaken}
                                                className={"bg-card h-11 px-3"}
                                            />
                                            {nameTaken && (
                                                <ErrorMessage>{t("error.tag-name-already-exists")}</ErrorMessage>
                                            )}
                                            <TagColorPicker
                                                value={newTag.color}
                                                onChange={(color) => setNewTag({ ...newTag, color })}
                                            />
                                            <div className={"flex justify-end gap-2"}>
                                                <Button type="button" variant="ghost" onClick={() => setNewTag(null)}>
                                                    {tg("button.cancel")}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    disabled={
                                                        typedName.length === 0 || nameTaken || createTag.isPending
                                                    }
                                                    onClick={() => void createNewTag()}
                                                >
                                                    {createTag.isPending && <Spinner />}
                                                    {t("button.create-tag")}
                                                </Button>
                                            </div>
                                        </Card>
                                    )}
                                </div>
                            );
                        }}
                    </form.Field>
                </section>

                <section>
                    <SectionHeading>{t("heading.ingredients")}</SectionHeading>
                    <form.Field name="ingredients" mode="array">
                        {(ingredients) => (
                            <div className={"flex flex-col gap-2"}>
                                {ingredients.state.value.length > 0 && (
                                    <Card className={"gap-0 divide-y rounded-2xl py-0 shadow-sm"}>
                                        {ingredients.state.value.map((_, index) => (
                                            <div key={index} className={"flex flex-col px-2 py-1"}>
                                                <div
                                                    className={
                                                        "grid grid-cols-[auto_1fr_auto] items-center gap-1 sm:grid-cols-[1fr_auto_auto_auto]"
                                                    }
                                                >
                                                    <form.Field
                                                        name={`ingredients[${index}].name`}
                                                        validators={{
                                                            onSubmit: ({ value, fieldApi }) =>
                                                                value.length === 0 &&
                                                                !isEmptyIngredient(
                                                                    fieldApi.form.getFieldValue(
                                                                        `ingredients[${index}]`,
                                                                    ),
                                                                )
                                                                    ? t("error.ingre-name")
                                                                    : undefined,
                                                            onChange: ({ value }) => tooLong(value, 255),
                                                        }}
                                                    >
                                                        {(f) => (
                                                            <Input
                                                                ref={(element) => {
                                                                    if (element && focusNext.current === f.name) {
                                                                        focusNext.current = null;
                                                                        element.focus();
                                                                    }
                                                                }}
                                                                value={f.state.value}
                                                                onChange={(e) => f.handleChange(e.target.value)}
                                                                placeholder={t("label.ingredient-name")}
                                                                aria-label={t("label.ingredient-name")}
                                                                aria-invalid={f.state.meta.errors.length > 0}
                                                                className={
                                                                    "col-span-2 h-9 border-transparent px-2 sm:col-span-1 dark:bg-transparent"
                                                                }
                                                            />
                                                        )}
                                                    </form.Field>
                                                    <form.Field
                                                        name={`ingredients[${index}].amountText`}
                                                        validators={{
                                                            onBlur: ({ value }) =>
                                                                parseAmount(value)
                                                                    ? undefined
                                                                    : t("error.ingre-amount-invalid"),
                                                            onSubmit: ({ value, fieldApi }) =>
                                                                parseAmount(value)?.amount === null &&
                                                                fieldApi.form.getFieldValue(
                                                                    `ingredients[${index}].unit`,
                                                                )
                                                                    ? t("error.ingre-amount-for-unit")
                                                                    : undefined,
                                                        }}
                                                    >
                                                        {(f) => (
                                                            <Input
                                                                value={f.state.value}
                                                                onChange={(e) => {
                                                                    f.handleChange(e.target.value);
                                                                    const parsed = parseAmount(e.target.value);
                                                                    if (!parsed) return;
                                                                    form.setFieldValue(
                                                                        `ingredients[${index}].amount`,
                                                                        parsed.amount,
                                                                    );
                                                                    form.setFieldValue(
                                                                        `ingredients[${index}].upper_amount`,
                                                                        parsed.upperAmount,
                                                                    );
                                                                    // Clears the error of an earlier blur
                                                                    void f.validate("blur");
                                                                }}
                                                                onBlur={f.handleBlur}
                                                                placeholder={t("label.amount")}
                                                                aria-label={t("label.amount")}
                                                                aria-invalid={f.state.meta.errors.length > 0}
                                                                className={
                                                                    "col-start-1 h-9 w-20 border-transparent px-2 text-right tabular-nums sm:col-start-auto dark:bg-transparent"
                                                                }
                                                            />
                                                        )}
                                                    </form.Field>
                                                    <form.Field name={`ingredients[${index}].unit`}>
                                                        {(f) => (
                                                            <NativeSelect
                                                                value={f.state.value ?? ""}
                                                                onChange={(e) =>
                                                                    f.handleChange(
                                                                        e.target.value === ""
                                                                            ? null
                                                                            : (e.target.value as Units),
                                                                    )
                                                                }
                                                                aria-label={t("accessibility.unit")}
                                                                className={cn(
                                                                    "w-32 border-transparent px-2 shadow-none dark:bg-transparent",
                                                                    !f.state.value && "text-muted-foreground",
                                                                )}
                                                            >
                                                                <NativeSelectOption value={""}>
                                                                    {t("label.unit")}
                                                                </NativeSelectOption>
                                                                <form.Subscribe
                                                                    selector={(state) =>
                                                                        state.values.ingredients[index]?.upper_amount ??
                                                                        state.values.ingredients[index]?.amount ??
                                                                        1
                                                                    }
                                                                >
                                                                    {(count) =>
                                                                        Object.values(Units).map((unit) => (
                                                                            <NativeSelectOption key={unit} value={unit}>
                                                                                {t(UNIT_LABEL_KEY[unit], { count })}
                                                                            </NativeSelectOption>
                                                                        ))
                                                                    }
                                                                </form.Subscribe>
                                                            </NativeSelect>
                                                        )}
                                                    </form.Field>
                                                    <Button
                                                        variant={"ghost"}
                                                        size={"icon"}
                                                        aria-label={t("accessibility.remove-ingredient")}
                                                        onClick={() => ingredients.removeValue(index)}
                                                        className={
                                                            "text-muted-foreground col-start-3 row-start-1 rounded-full sm:col-start-auto sm:row-start-auto"
                                                        }
                                                    >
                                                        <XIcon className={"size-[15px]"} />
                                                    </Button>
                                                </div>
                                                <form.Subscribe
                                                    selector={(state) => [
                                                        ...(state.fieldMeta[`ingredients[${index}].name`]?.errors ??
                                                            []),
                                                        ...(state.fieldMeta[`ingredients[${index}].amountText`]
                                                            ?.errors ?? []),
                                                    ]}
                                                >
                                                    {(errors) =>
                                                        errors.length > 0 && (
                                                            <div className={"px-2 pb-1"}>
                                                                <FieldErrors errors={errors} />
                                                            </div>
                                                        )
                                                    }
                                                </form.Subscribe>
                                            </div>
                                        ))}
                                    </Card>
                                )}
                                <Button
                                    variant={"outline"}
                                    onClick={() => {
                                        focusNext.current = `ingredients[${ingredients.state.value.length}].name`;
                                        ingredients.pushValue({ ...EMPTY_INGREDIENT, amountText: "" });
                                    }}
                                    className={
                                        "text-muted-foreground h-10 w-full gap-2 rounded-2xl border-dashed bg-transparent text-[13px]"
                                    }
                                >
                                    <PlusIcon className={"size-[15px]"} />
                                    {t("button.add-ingredient")}
                                </Button>
                            </div>
                        )}
                    </form.Field>
                </section>

                <section>
                    <SectionHeading>{t("heading.steps")}</SectionHeading>
                    <form.Field name="steps" mode="array">
                        {(steps) => (
                            <div className={"flex flex-col gap-2"}>
                                {steps.state.value.length > 0 && (
                                    <Card className={"gap-0 rounded-2xl py-0 shadow-sm"}>
                                        <ol className={"divide-y"}>
                                            {steps.state.value.map((_, index) => (
                                                <li key={index} className={"flex items-start gap-1 px-2 py-1"}>
                                                    <span
                                                        className={
                                                            "text-primary w-7 shrink-0 px-2 font-serif text-lg leading-9 font-medium tabular-nums"
                                                        }
                                                    >
                                                        {index + 1}
                                                    </span>
                                                    <form.Field
                                                        name={`steps[${index}].step`}
                                                        validators={{
                                                            onSubmit: ({ value }) =>
                                                                value.length === 0
                                                                    ? t("error.step-length-zero")
                                                                    : undefined,
                                                            onChange: ({ value }) => tooLong(value, 2048),
                                                        }}
                                                    >
                                                        {(f) => (
                                                            <div className={"flex min-w-0 flex-1 flex-col"}>
                                                                <Textarea
                                                                    ref={(element) => {
                                                                        if (element && focusNext.current === f.name) {
                                                                            focusNext.current = null;
                                                                            element.focus();
                                                                        }
                                                                    }}
                                                                    rows={1}
                                                                    value={f.state.value}
                                                                    onChange={(e) => f.handleChange(e.target.value)}
                                                                    placeholder={t("label.step-describe")}
                                                                    aria-label={t("accessibility.step")}
                                                                    aria-invalid={f.state.meta.errors.length > 0}
                                                                    className={
                                                                        "min-h-9 resize-none rounded-lg border-transparent px-2 py-1.5 leading-6 shadow-none md:leading-6 dark:bg-transparent"
                                                                    }
                                                                />
                                                                {f.state.meta.errors.length > 0 && (
                                                                    <div className={"px-2 pb-1"}>
                                                                        <FieldErrors errors={f.state.meta.errors} />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </form.Field>
                                                    <Button
                                                        variant={"ghost"}
                                                        size={"icon"}
                                                        aria-label={t("accessibility.remove-step")}
                                                        onClick={() => steps.removeValue(index)}
                                                        className={"text-muted-foreground mt-0.5 rounded-full"}
                                                    >
                                                        <XIcon className={"size-[15px]"} />
                                                    </Button>
                                                </li>
                                            ))}
                                        </ol>
                                    </Card>
                                )}
                                <Button
                                    variant={"outline"}
                                    onClick={() => {
                                        focusNext.current = `steps[${steps.state.value.length}].step`;
                                        steps.pushValue({ index: steps.state.value.length, step: "" });
                                    }}
                                    className={
                                        "text-muted-foreground h-10 w-full gap-2 rounded-2xl border-dashed bg-transparent text-[13px]"
                                    }
                                >
                                    <PlusIcon className={"size-[15px]"} />
                                    {t("button.add-step")}
                                </Button>
                            </div>
                        )}
                    </form.Field>
                </section>

                <div className={"mt-4 flex items-center justify-between gap-2"}>
                    <Link {...back} className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "px-4")}>
                        {tg("button.cancel")}
                    </Link>
                    <form.Subscribe selector={(state) => state.isSubmitting}>
                        {(isSubmitting) => (
                            <Button type="submit" size="lg" className={"px-4"} disabled={isSubmitting}>
                                {isSubmitting && <Spinner />}
                                {tg("button.save")}
                            </Button>
                        )}
                    </form.Subscribe>
                </div>
            </HeadingLayout>
        </Form>
    );
}

/**
 * Renders the validation errors of a field
 */
function FieldErrors(props: { errors: Array<string | undefined> }) {
    return props.errors.map((err) => err && <ErrorMessage key={err}>{err}</ErrorMessage>);
}

/** A recipe ingredient in the form: the amount is edited as text and read into `amount` and `upper_amount` */
type IngredientRow = FullIngredient & {
    /** The amount as typed, see {@link parseAmount} */
    amountText: string;
};

/** A new recipe ingredient row, without amount and unit */
const EMPTY_INGREDIENT: FullIngredient = { name: "", amount: null, upper_amount: null, unit: null };

/** Whether an ingredient row was left blank, such rows are dropped on save */
function isEmptyIngredient(ingredient: IngredientRow) {
    return ingredient.name.trim().length === 0 && ingredient.amountText.trim().length === 0 && !ingredient.unit;
}
