// PROTOTYPE, throwaway. C: the page starts with the link. Open points are gathered and fixed in one card, the rest reads like a recipe.
import React from "react";
import { CheckIcon, Link2Icon, PencilIcon, PlusIcon } from "lucide-react";
import HeadingLayout from "@/components/layouts/heading-layout.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Card } from "@/components/ui/card.tsx";
import { SectionHeading } from "@/components/ui/heading.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { ErrorMessage, Text } from "@/components/ui/text.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { emptyRow, emptyStep, findIssues, type Issue, isImported, type Scenario, useDraft } from "./draft.ts";
import { RowInputs } from "./parts.tsx";

export function VariantC(props: { scenario: Scenario }) {
    const state = useDraft(props.scenario);
    const { draft, patch } = state;
    const [started, setStarted] = React.useState(isImported(props.scenario));
    const [editing, setEditing] = React.useState(false);
    const [todo, setTodo] = React.useState<Array<Issue>>([]);
    const [done, setDone] = React.useState<Array<string>>([]);
    const open = todo.filter((issue) => !done.includes(issue.id));

    React.useEffect(() => {
        setTodo(findIssues(draft));
        setDone([]);
        // eslint-disable-next-line
    }, [draft.source]);

    const layout = (children: React.ReactNode) => (
        <HeadingLayout
            className={"mx-auto max-w-2xl"}
            heading={"New recipe"}
            back={{ to: "/app/recipes", search: {} }}
            breadcrumbs={[{ label: "Recipes" }, { label: "New recipe" }]}
        >
            {children}
        </HeadingLayout>
    );

    if (!started) {
        return layout(
            <form
                className={"flex flex-col items-center gap-4 py-10 text-center"}
                onSubmit={(e) => {
                    e.preventDefault();
                    void state.runImport().then((ok) => ok && setStarted(true));
                }}
            >
                <span className={"bg-accent text-primary grid size-14 place-items-center rounded-full"}>
                    <Link2Icon className={"size-6"} />
                </span>
                <Text>Found a recipe online? Paste its address.</Text>
                <Input
                    autoFocus
                    value={state.url}
                    onChange={(e) => {
                        state.setUrl(e.target.value);
                        state.setError(null);
                    }}
                    inputMode={"url"}
                    placeholder={"https://"}
                    aria-label={"Address of the recipe page"}
                    aria-invalid={state.error !== null}
                    className={"bg-card h-14 px-4 text-center text-base md:text-base"}
                />
                {state.error && <ErrorMessage className={"text-wrap"}>{state.error}</ErrorMessage>}
                <Button type={"submit"} className={"h-11 w-full"} disabled={state.loading || !state.url}>
                    {state.loading && <Spinner />}
                    {state.loading ? "Reading the page..." : "Import"}
                </Button>
                <Button
                    variant={"link"}
                    onClick={() => {
                        setEditing(true);
                        setStarted(true);
                    }}
                >
                    Write it myself
                </Button>
            </form>,
        );
    }

    const blocked = open.some((i) => i.blocking) || findIssues(draft).some((i) => i.blocking);

    return layout(
        <>
            {draft.source && (
                <span className={"text-muted-foreground px-1 text-sm"}>
                    Imported from <span className={"text-foreground font-medium"}>{draft.source}</span>
                    {draft.sameSource && (
                        <>
                            . You already have this recipe:{" "}
                            <a className={"text-primary underline"} href={"#"}>
                                {draft.sameSource}
                            </a>
                        </>
                    )}
                </span>
            )}
            {open.length > 0 && (
                <Card className={"gap-0 divide-y rounded-2xl py-0 ring-2 ring-amber-500/60"}>
                    <div className={"bg-amber-500/10 px-4 py-3 text-sm font-medium"}>
                        {open.length} {open.length === 1 ? "thing" : "things"} to check first
                    </div>
                    {open.map((issue) => {
                        const row = draft.rows.find((r) => `row-${r.id}` === issue.id);
                        const step = draft.steps.find((s) => `step-${s.id}` === issue.id);
                        const solved = !findIssues(draft).some((i) => i.id === issue.id && i.blocking);
                        return (
                            <div key={issue.id} className={"flex items-end gap-2 px-3 py-2"}>
                                <div className={"min-w-0 flex-1"}>
                                    <div className={"text-muted-foreground px-2 text-[13px]"}>
                                        {row ? `On the page: "${issue.text}"` : issue.text}
                                    </div>
                                    {row && <RowInputs state={state} row={row} />}
                                    {issue.id === "name" && (
                                        <Input
                                            value={draft.name}
                                            onChange={(e) => patch({ name: e.target.value })}
                                            aria-label={"Name"}
                                        />
                                    )}
                                    {issue.id === "servings" && (
                                        <Input
                                            inputMode={"numeric"}
                                            value={draft.servings}
                                            onChange={(e) => patch({ servings: e.target.value })}
                                            placeholder={"Servings"}
                                            aria-label={"Servings"}
                                            className={"w-28"}
                                        />
                                    )}
                                    {step && (
                                        <Textarea
                                            value={step.text}
                                            onChange={(e) => state.patchStep(step.id, e.target.value)}
                                            aria-label={"Step"}
                                            className={"max-h-40"}
                                        />
                                    )}
                                </div>
                                <Button
                                    variant={"outline"}
                                    size={"icon"}
                                    aria-label={"Done"}
                                    disabled={!solved}
                                    onClick={() => setDone([...done, issue.id])}
                                    className={"mb-0.5 rounded-full"}
                                >
                                    <CheckIcon />
                                </Button>
                            </div>
                        );
                    })}
                </Card>
            )}

            {editing ? (
                <>
                    <Input
                        value={draft.name}
                        onChange={(e) => patch({ name: e.target.value })}
                        placeholder={"Name"}
                        aria-label={"Name"}
                        className={"bg-card h-12 px-3 font-medium"}
                    />
                    <Textarea
                        value={draft.description}
                        onChange={(e) => patch({ description: e.target.value })}
                        placeholder={"Description of the Recipe"}
                        aria-label={"Description"}
                        className={"bg-card resize-none p-3"}
                    />
                    <Input
                        inputMode={"numeric"}
                        value={draft.servings}
                        onChange={(e) => patch({ servings: e.target.value })}
                        placeholder={"Servings"}
                        aria-label={"Servings"}
                        className={"bg-card h-12 px-3"}
                    />
                    <section>
                        <SectionHeading>Ingredients</SectionHeading>
                        <Card className={"gap-0 divide-y rounded-2xl px-2 py-0"}>
                            {draft.rows.map((row) => (
                                <RowInputs key={row.id} state={state} row={row} />
                            ))}
                            <Button variant={"ghost"} onClick={() => patch({ rows: [...draft.rows, emptyRow()] })}>
                                <PlusIcon />
                                Add Ingredient
                            </Button>
                        </Card>
                    </section>
                    <section>
                        <SectionHeading>Steps</SectionHeading>
                        <Card className={"gap-2 rounded-2xl p-2"}>
                            {draft.steps.map((step) => (
                                <Textarea
                                    key={step.id}
                                    value={step.text}
                                    onChange={(e) => state.patchStep(step.id, e.target.value)}
                                    placeholder={"Describe this step"}
                                    aria-label={"Step"}
                                />
                            ))}
                            <Button variant={"ghost"} onClick={() => patch({ steps: [...draft.steps, emptyStep()] })}>
                                <PlusIcon />
                                Add Step
                            </Button>
                        </Card>
                    </section>
                </>
            ) : (
                <Card className={"gap-4 rounded-2xl p-5"}>
                    <div className={"flex items-start justify-between gap-2"}>
                        <div>
                            <div className={"font-serif text-2xl"}>{draft.name}</div>
                            <div className={"text-muted-foreground"}>{draft.description}</div>
                            {draft.servings && <div className={"mt-1"}>Serves {draft.servings}</div>}
                        </div>
                        <Button variant={"outline"} onClick={() => setEditing(true)}>
                            <PencilIcon />
                            Edit
                        </Button>
                    </div>
                    <ul className={"divide-y"}>
                        {draft.rows.map((row) => (
                            <li key={row.id} className={"flex gap-3 py-1.5"}>
                                <span className={"text-muted-foreground w-32 shrink-0 text-right tabular-nums"}>
                                    {row.amount} {row.unit}
                                </span>
                                {row.name}
                            </li>
                        ))}
                    </ul>
                    <ol className={"flex flex-col gap-3"}>
                        {draft.steps.map((step, index) => (
                            <li key={step.id} className={"flex gap-3"}>
                                <span className={"text-primary font-serif text-lg leading-5"}>{index + 1}</span>
                                <span className={"line-clamp-6"}>{step.text}</span>
                            </li>
                        ))}
                    </ol>
                </Card>
            )}
            <div className={"mt-4 flex items-center justify-between"}>
                <Button variant={"ghost"} size={"lg"}>
                    Cancel
                </Button>
                <Button size={"lg"} className={"px-4"} disabled={blocked}>
                    Save
                </Button>
            </div>
        </>,
    );
}
