// PROTOTYPE, throwaway. Small pieces the variants share; each variant owns its layout.
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { XIcon } from "lucide-react";
import { type DraftState, type Row, UNITS } from "./draft.ts";

/** Amount, unit and name of one ingredient, in the order of today's form */
export function RowInputs(props: { state: DraftState; row: Row; onEdit?: Partial<Row> }) {
    const { row, state } = props;
    const edit = (next: Partial<Row>) => state.patchRow(row.id, { ...next, ...props.onEdit });
    return (
        <div className={"flex items-center gap-1"}>
            <Input
                value={row.name}
                onChange={(e) => edit({ name: e.target.value })}
                placeholder={"Ingredient Name"}
                aria-label={"Ingredient Name"}
                className={"h-9 min-w-0 flex-1 border-transparent px-2 dark:bg-transparent"}
            />
            <Input
                value={row.amount}
                onChange={(e) => edit({ amount: e.target.value })}
                placeholder={"Amount"}
                aria-label={"Amount"}
                className={"h-9 w-16 border-transparent px-2 text-right tabular-nums dark:bg-transparent"}
            />
            <NativeSelect
                value={row.unit}
                onChange={(e) => edit({ unit: e.target.value })}
                aria-label={"Unit"}
                className={"w-28 border-transparent px-2 shadow-none sm:w-32 dark:bg-transparent"}
            >
                <NativeSelectOption value={""}>no unit</NativeSelectOption>
                {UNITS.map((unit) => (
                    <NativeSelectOption key={unit} value={unit}>
                        {unit}
                    </NativeSelectOption>
                ))}
            </NativeSelect>
            <Button
                variant={"ghost"}
                size={"icon"}
                aria-label={"Remove ingredient"}
                onClick={() => state.patch({ rows: state.draft.rows.filter((r) => r.id !== row.id) })}
                className={"text-muted-foreground rounded-full"}
            >
                <XIcon className={"size-[15px]"} />
            </Button>
        </div>
    );
}
