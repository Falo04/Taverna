// PROTOTYPE, throwaway. The floating bar to flip variants and pick what the fake import answers.
import React from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { SCENARIOS, type Scenario } from "./draft.ts";

export const VARIANTS = { A: "Two tabs, marks in place", B: "Link bar and review bar", C: "To-do list first" } as const;
export type Variant = keyof typeof VARIANTS;

export function PrototypeSwitcher() {
    const search = useSearch({ from: "/_app/app/recipes/create" });
    const navigate = useNavigate();
    const go = (next: { variant?: Variant; scenario?: Scenario }) =>
        void navigate({ to: "/app/recipes/create", search: { ...search, ...next }, replace: true });
    const keys = Object.keys(VARIANTS) as Array<Variant>;
    const cycle = (by: number) =>
        go({ variant: keys[(keys.indexOf(search.variant) + by + keys.length) % keys.length] });

    React.useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable], [role=group]")) return;
            if (e.key === "ArrowLeft") cycle(-1);
            if (e.key === "ArrowRight") cycle(1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    return (
        <div
            className={
                "fixed bottom-3 left-1/2 z-50 flex w-max max-w-[96vw] -translate-x-1/2 flex-wrap items-center justify-center gap-x-3 rounded-2xl bg-black px-3 py-1.5 text-xs text-white shadow-xl ring-2 ring-fuchsia-500"
            }
        >
            <div className={"flex items-center gap-1"}>
                <button type={"button"} aria-label={"Previous variant"} onClick={() => cycle(-1)} className={"p-1"}>
                    <ChevronLeftIcon className={"size-4"} />
                </button>
                <span className={"min-w-44 text-center font-medium"}>
                    {search.variant} ({VARIANTS[search.variant]})
                </span>
                <button type={"button"} aria-label={"Next variant"} onClick={() => cycle(1)} className={"p-1"}>
                    <ChevronRightIcon className={"size-4"} />
                </button>
            </div>
            <label className={"flex items-center gap-1"}>
                Import gives:
                <select
                    value={search.scenario}
                    onChange={(e) => go({ scenario: e.target.value as Scenario })}
                    className={"rounded bg-white/15 px-1 py-0.5 [&>option]:text-black"}
                >
                    {Object.entries(SCENARIOS).map(([key, label]) => (
                        <option key={key} value={key}>
                            {label}
                        </option>
                    ))}
                </select>
            </label>
        </div>
    );
}
