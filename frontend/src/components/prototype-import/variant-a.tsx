// PROTOTYPE, throwaway. A: the tabs that are already on the page; marks sit in the row they belong to.
import React from "react";
import { CheckIcon, Link2Icon, PenLineIcon, PlusIcon, TriangleAlertIcon, UsersIcon } from "lucide-react";
import { toast } from "sonner";
import HeadingLayout from "@/components/layouts/heading-layout.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Card } from "@/components/ui/card.tsx";
import { SectionHeading } from "@/components/ui/heading.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { ErrorMessage, Text } from "@/components/ui/text.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { cn } from "@/utils/utils.ts";
import { ERRORS, emptyRow, emptyStep, findIssues, type Scenario, useDraft } from "./draft.ts";
import { RowInputs } from "./parts.tsx";

export function VariantA(props: { scenario: Scenario }) {
    const state = useDraft(props.scenario);
    const { draft, patch } = state;
    const [tab, setTab] = React.useState(props.scenario in ERRORS ? "import" : "write");
    const [editedRow, setEditedRow] = React.useState<number | null>(null);
    const issues = findIssues(draft);
    const has = (id: string) => issues.some((issue) => issue.id === id);
    const toCheck = draft.rows.filter((r) => r.uncertain).length;
    const blocked = issues.some((i) => i.blocking);
    const [confirmSave, setConfirmSave] = React.useState(false);
    const save = () => {
        setConfirmSave(false);
        toast.success("Prototype: the recipe would be saved now");
    };

    return (
        <HeadingLayout
            className={"mx-auto max-w-2xl"}
            heading={"New recipe"}
            back={{ to: "/app/recipes", search: {} }}
            breadcrumbs={[{ label: "Recipes" }, { label: "New recipe" }]}
        >
            <ToggleGroup
                variant={"segmented"}
                value={[tab]}
                onValueChange={(next) => next[0] && setTab(next[0] as string)}
                className={"grid w-full grid-cols-2"}
            >
                <ToggleGroupItem value={"write"} className={"h-10 text-[13px]"}>
                    <PenLineIcon />
                    Write it
                </ToggleGroupItem>
                <ToggleGroupItem value={"import"} className={"h-10 text-[13px]"}>
                    <Link2Icon />
                    Import from link
                </ToggleGroupItem>
            </ToggleGroup>

            {tab === "import" ? (
                <form
                    className={"flex flex-col gap-3"}
                    onSubmit={(e) => {
                        e.preventDefault();
                        void state.runImport().then((ok) => ok && setTab("write"));
                    }}
                >
                    <Input
                        autoFocus
                        value={state.url}
                        onChange={(e) => {
                            state.setUrl(e.target.value);
                            state.setError(null);
                        }}
                        inputMode={"url"}
                        placeholder={"https://www.chefkoch.de/rezepte/..."}
                        aria-label={"Address of the recipe page"}
                        aria-invalid={state.error !== null}
                        className={"bg-card h-12 px-3 text-[15px] md:text-[15px]"}
                    />
                    {state.error && <ErrorMessage className={"text-wrap"}>{state.error}</ErrorMessage>}
                    <Text className={"text-sm sm:text-sm"}>
                        Paste the address of a recipe page. You can check and change everything before it is saved.
                        {(state.typed || draft.source) && " This replaces what is in the form now."}
                    </Text>
                    <Button type={"submit"} size={"lg"} className={"h-11"} disabled={state.loading || !state.url}>
                        {state.loading && <Spinner />}
                        {state.loading ? "Reading the page..." : "Import"}
                    </Button>
                </form>
            ) : (
                <>
                    {draft.source && (
                        <div className={"flex flex-col gap-1 px-1 text-sm"}>
                            <span className={"text-muted-foreground"}>
                                Imported from <span className={"text-foreground font-medium"}>{draft.source}</span>.
                                Please compare it with the page before saving.
                            </span>
                            {draft.sameSource && (
                                <span>
                                    You already have this recipe:{" "}
                                    <a className={"text-primary underline"} href={"#"}>
                                        {draft.sameSource}
                                    </a>
                                </span>
                            )}
                        </div>
                    )}
                    <div className={"flex flex-col gap-3"}>
                        <div className={"flex flex-col gap-1"}>
                            <Input
                                value={draft.name}
                                onChange={(e) => patch({ name: e.target.value })}
                                placeholder={"Name"}
                                aria-label={"Name"}
                                aria-invalid={has("name")}
                                className={"bg-card h-12 px-3 text-[15px] font-medium md:text-[15px]"}
                            />
                            {has("name") && <ErrorMessage>A recipe with this name already exists</ErrorMessage>}
                        </div>
                        <Textarea
                            rows={3}
                            value={draft.description}
                            onChange={(e) => patch({ description: e.target.value })}
                            placeholder={"Description of the Recipe"}
                            aria-label={"Description"}
                            className={"bg-card resize-none p-3"}
                        />
                        <div className={"flex flex-col gap-1"}>
                            <div className={"relative"}>
                                <UsersIcon
                                    className={
                                        "text-muted-foreground pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2"
                                    }
                                />
                                <Input
                                    inputMode={"numeric"}
                                    value={draft.servings}
                                    onChange={(e) => patch({ servings: e.target.value })}
                                    placeholder={"Servings"}
                                    aria-label={"Servings"}
                                    aria-invalid={has("servings")}
                                    className={"bg-card h-12 ps-9"}
                                />
                            </div>
                            {has("servings") && <ErrorMessage>The page doesn't say how many servings</ErrorMessage>}
                        </div>
                    </div>

                    <section>
                        <SectionHeading>Ingredients</SectionHeading>
                        <div className={"flex flex-col gap-2"}>
                            {toCheck > 0 && (
                                <span
                                    className={
                                        "flex items-center gap-1.5 px-1 text-sm text-amber-700 dark:text-amber-400"
                                    }
                                >
                                    <TriangleAlertIcon className={"size-4"} />
                                    {toCheck} {toCheck === 1 ? "line needs" : "lines need"} a look
                                </span>
                            )}
                            <Card className={"gap-0 divide-y rounded-2xl py-0 shadow-sm"}>
                                {draft.rows.map((row) => (
                                    <div
                                        key={row.id}
                                        onChange={() => row.uncertain && setEditedRow(row.id)}
                                        onBlur={(e) => {
                                            if (editedRow === row.id && !e.currentTarget.contains(e.relatedTarget))
                                                setEditedRow(null);
                                        }}
                                        className={cn("px-2 py-1", row.uncertain && "bg-amber-500/10")}
                                    >
                                        <RowInputs state={state} row={row} onEdit={{ uncertain: false }} />
                                        {(row.uncertain || editedRow === row.id) && (
                                            <div className={"flex items-center gap-2 px-2 pb-1 text-[13px]"}>
                                                <span
                                                    className={cn(
                                                        "min-w-0 flex-1",
                                                        row.uncertain
                                                            ? "text-amber-800 dark:text-amber-300"
                                                            : "text-muted-foreground",
                                                    )}
                                                >
                                                    On the page: "{row.raw}"
                                                </span>
                                                {row.uncertain && (
                                                    <Button
                                                        variant={"ghost"}
                                                        size={"sm"}
                                                        onClick={() => state.patchRow(row.id, { uncertain: false })}
                                                    >
                                                        <CheckIcon />
                                                        OK
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </Card>
                            <Button
                                variant={"outline"}
                                onClick={() => patch({ rows: [...draft.rows, emptyRow()] })}
                                className={
                                    "text-muted-foreground h-10 w-full gap-2 rounded-2xl border-dashed bg-transparent text-[13px]"
                                }
                            >
                                <PlusIcon className={"size-[15px]"} />
                                Add Ingredient
                            </Button>
                        </div>
                    </section>

                    <section>
                        <SectionHeading>Steps</SectionHeading>
                        <Card className={"gap-0 divide-y rounded-2xl py-0 shadow-sm"}>
                            {draft.steps.map((step, index) => (
                                <div key={step.id} className={"flex items-start px-2 py-1"}>
                                    <span className={"text-primary w-7 shrink-0 px-2 font-serif text-lg leading-9"}>
                                        {index + 1}
                                    </span>
                                    <div className={"min-w-0 flex-1"}>
                                        <Textarea
                                            rows={1}
                                            value={step.text}
                                            onChange={(e) => state.patchStep(step.id, e.target.value)}
                                            placeholder={"Describe this step"}
                                            aria-label={"Step"}
                                            aria-invalid={has(`step-${step.id}`)}
                                            className={
                                                "min-h-9 resize-none rounded-lg border-transparent px-2 py-1.5 shadow-none dark:bg-transparent"
                                            }
                                        />
                                        {has(`step-${step.id}`) && (
                                            <ErrorMessage className={"p-1 text-wrap"}>
                                                {step.text.length - 2048} characters too long, shorten or split it
                                            </ErrorMessage>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </Card>
                        <Button
                            variant={"outline"}
                            onClick={() => patch({ steps: [...draft.steps, emptyStep()] })}
                            className={
                                "text-muted-foreground mt-2 h-10 w-full gap-2 rounded-2xl border-dashed bg-transparent text-[13px]"
                            }
                        >
                            <PlusIcon className={"size-[15px]"} />
                            Add Step
                        </Button>
                    </section>

                    {confirmSave && toCheck > 0 ? (
                        <div key={"confirm"} className={"mt-4 flex flex-wrap items-center justify-end gap-2"}>
                            <span
                                className={
                                    "w-full text-right text-sm text-amber-700 sm:w-auto sm:flex-1 sm:text-left dark:text-amber-400"
                                }
                            >
                                {toCheck} {toCheck === 1 ? "line still needs" : "lines still need"} a look
                            </span>
                            <Button variant={"ghost"} size={"lg"} onClick={() => setConfirmSave(false)}>
                                Keep checking
                            </Button>
                            <Button size={"lg"} className={"px-4"} disabled={blocked} onClick={save}>
                                Save anyway?
                            </Button>
                        </div>
                    ) : (
                        <div key={"save"} className={"mt-4 flex items-center justify-between"}>
                            <Button variant={"ghost"} size={"lg"}>
                                Cancel
                            </Button>
                            <Button
                                size={"lg"}
                                className={"px-4"}
                                disabled={blocked}
                                onClick={() => (toCheck > 0 ? setConfirmSave(true) : save())}
                            >
                                Save
                            </Button>
                        </div>
                    )}
                </>
            )}
        </HeadingLayout>
    );
}
