// PROTOTYPE, throwaway. B: no modes. A link bar on top of the form, and a sticky bar that walks through the open points.
import React from "react";
import { ArrowDownIcon, CheckIcon, Link2Icon, PlusIcon, UsersIcon } from "lucide-react";
import HeadingLayout from "@/components/layouts/heading-layout.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Card } from "@/components/ui/card.tsx";
import { SectionHeading } from "@/components/ui/heading.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { ErrorMessage } from "@/components/ui/text.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/utils/utils.ts";
import { emptyRow, emptyStep, findIssues, type Scenario, useDraft } from "./draft.ts";
import { RowInputs } from "./parts.tsx";

export function VariantB(props: { scenario: Scenario }) {
    const state = useDraft(props.scenario);
    const { draft, patch } = state;
    const [askReplace, setAskReplace] = React.useState(false);
    const [current, setCurrent] = React.useState<string | null>(null);
    const issues = findIssues(draft);
    const at = issues.findIndex((issue) => issue.id === current);
    const shown = at >= 0 ? issues[at] : undefined;

    const jump = (id: string | undefined) => {
        setCurrent(id ?? null);
        if (!id) return;
        const target = document.getElementById(id);
        target?.scrollIntoView({ block: "center", behavior: "smooth" });
        target?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
    };
    const spot = (id: string) =>
        cn("rounded-xl transition-shadow", current === id && issues.some((i) => i.id === id) && "ring-ring ring-2");
    const run = () => {
        setAskReplace(false);
        setCurrent(null);
        void state.runImport();
    };

    return (
        <HeadingLayout
            className={"mx-auto max-w-2xl"}
            heading={"New recipe"}
            back={{ to: "/app/recipes", search: {} }}
            breadcrumbs={[{ label: "Recipes" }, { label: "New recipe" }]}
        >
            <form
                className={"bg-muted flex flex-col gap-2 rounded-2xl p-2"}
                onSubmit={(e) => {
                    e.preventDefault();
                    if (state.typed) setAskReplace(true);
                    else run();
                }}
            >
                {draft.source ? (
                    <div className={"flex flex-wrap items-center gap-x-2 px-2 py-1 text-sm"}>
                        <Link2Icon className={"text-muted-foreground size-4"} />
                        <span className={"flex-1"}>
                            Imported from <span className={"font-medium"}>{draft.source}</span>
                            {draft.sameSource && (
                                <>
                                    . You already have this recipe:{" "}
                                    <a className={"text-primary underline"} href={"#"}>
                                        {draft.sameSource}
                                    </a>
                                </>
                            )}
                        </span>
                    </div>
                ) : (
                    <div className={"flex gap-2"}>
                        <div className={"relative min-w-0 flex-1"}>
                            <Link2Icon
                                className={
                                    "text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                                }
                            />
                            <Input
                                value={state.url}
                                onChange={(e) => {
                                    state.setUrl(e.target.value);
                                    state.setError(null);
                                    setAskReplace(false);
                                }}
                                inputMode={"url"}
                                placeholder={"Paste a link to fill in the form"}
                                aria-label={"Address of the recipe page"}
                                aria-invalid={state.error !== null}
                                className={"bg-card h-10 ps-9"}
                            />
                        </div>
                        <Button type={"submit"} className={"h-10 px-4"} disabled={state.loading || !state.url}>
                            {state.loading ? <Spinner /> : "Import"}
                        </Button>
                    </div>
                )}
                {state.error && <ErrorMessage className={"px-2 pb-1 text-wrap"}>{state.error}</ErrorMessage>}
                {askReplace && (
                    <div className={"flex items-center gap-2 px-2 pb-1 text-sm"}>
                        <span className={"flex-1"}>Replace what you have typed?</span>
                        <Button variant={"ghost"} size={"sm"} onClick={() => setAskReplace(false)}>
                            Cancel
                        </Button>
                        <Button size={"sm"} onClick={run}>
                            Replace
                        </Button>
                    </div>
                )}
            </form>

            <div
                className={cn(
                    "flex flex-col gap-4 transition-opacity",
                    state.loading && "pointer-events-none animate-pulse opacity-50",
                )}
            >
                <div id={"name"} className={spot("name")}>
                    <Input
                        value={draft.name}
                        onChange={(e) => patch({ name: e.target.value })}
                        placeholder={"Name"}
                        aria-label={"Name"}
                        className={"bg-card h-12 px-3 text-[15px] font-medium md:text-[15px]"}
                    />
                </div>
                <Textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => patch({ description: e.target.value })}
                    placeholder={"Description of the Recipe"}
                    aria-label={"Description"}
                    className={"bg-card resize-none p-3"}
                />
                <div id={"servings"} className={cn("relative", spot("servings"))}>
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
                        className={"bg-card h-12 ps-9"}
                    />
                </div>

                <section>
                    <SectionHeading>Ingredients</SectionHeading>
                    <Card className={"gap-0 divide-y overflow-visible rounded-2xl py-0 shadow-sm"}>
                        {draft.rows.map((row) => (
                            <div
                                key={row.id}
                                id={`row-${row.id}`}
                                className={cn("relative px-2 py-1", spot(`row-${row.id}`))}
                            >
                                {row.uncertain && (
                                    <span
                                        role={"img"}
                                        aria-label={"To check"}
                                        className={
                                            "absolute top-1/2 left-1 size-2 -translate-y-1/2 rounded-full bg-amber-500"
                                        }
                                    />
                                )}
                                <RowInputs state={state} row={row} />
                            </div>
                        ))}
                    </Card>
                    <Button
                        variant={"outline"}
                        onClick={() => patch({ rows: [...draft.rows, emptyRow()] })}
                        className={
                            "text-muted-foreground mt-2 h-10 w-full gap-2 rounded-2xl border-dashed bg-transparent text-[13px]"
                        }
                    >
                        <PlusIcon className={"size-[15px]"} />
                        Add Ingredient
                    </Button>
                </section>

                <section>
                    <SectionHeading>Steps</SectionHeading>
                    <Card className={"gap-0 divide-y overflow-visible rounded-2xl py-0 shadow-sm"}>
                        {draft.steps.map((step, index) => (
                            <div
                                key={step.id}
                                id={`step-${step.id}`}
                                className={cn("flex items-start px-2 py-1", spot(`step-${step.id}`))}
                            >
                                <span className={"text-primary w-7 shrink-0 px-2 font-serif text-lg leading-9"}>
                                    {index + 1}
                                </span>
                                <Textarea
                                    rows={1}
                                    value={step.text}
                                    onChange={(e) => state.patchStep(step.id, e.target.value)}
                                    placeholder={"Describe this step"}
                                    aria-label={"Step"}
                                    className={
                                        "min-h-9 flex-1 resize-none rounded-lg border-transparent px-2 py-1.5 shadow-none dark:bg-transparent"
                                    }
                                />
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
            </div>

            <div
                className={
                    "bg-popover sticky bottom-24 z-30 flex items-center gap-2 rounded-2xl border p-2 pl-4 shadow-lg sm:bottom-16"
                }
            >
                <div className={"min-w-0 flex-1 text-sm"}>
                    {shown ? (
                        <>
                            <div className={"text-muted-foreground text-xs"}>
                                {at + 1} of {issues.length} to check
                            </div>
                            <div className={"break-words"}>
                                {shown.id.startsWith("row-") ? `On the page: "${shown.text}"` : shown.text}
                            </div>
                        </>
                    ) : issues.length > 0 ? (
                        <span className={"font-medium"}>{issues.length} to check</span>
                    ) : (
                        <span className={"text-muted-foreground"}>{draft.source && "Nothing left to check"}</span>
                    )}
                </div>
                {shown?.id.startsWith("row-") && (
                    <Button
                        variant={"ghost"}
                        onClick={() => {
                            const next = issues[at + 1] ?? issues[at - 1];
                            state.patchRow(Number(shown.id.slice(4)), { uncertain: false });
                            jump(next?.id);
                        }}
                    >
                        <CheckIcon />
                        OK
                    </Button>
                )}
                {issues.length > 0 && (
                    <Button variant={"outline"} onClick={() => jump(issues[(at + 1) % issues.length].id)}>
                        <ArrowDownIcon />
                        {shown ? "Next" : "Show me"}
                    </Button>
                )}
                <Button disabled={issues.some((i) => i.blocking)}>Save</Button>
            </div>
        </HeadingLayout>
    );
}
