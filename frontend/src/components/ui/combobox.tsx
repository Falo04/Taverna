import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { cn } from "@/utils/utils";

const Combobox = ComboboxPrimitive.Root;

function ComboboxTrigger({ className, children, ...props }: ComboboxPrimitive.Trigger.Props) {
    return (
        <ComboboxPrimitive.Trigger
            data-slot="combobox-trigger"
            className={cn(
                "border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full min-w-0 items-center gap-2 rounded-lg border px-3 text-left text-sm shadow-xs outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50",
                className,
            )}
            {...props}
        >
            {children}
            <ChevronDownIcon className="text-muted-foreground ml-auto size-4 shrink-0" />
        </ComboboxPrimitive.Trigger>
    );
}

function ComboboxContent({
    className,
    align = "start",
    sideOffset = 6,
    ...props
}: ComboboxPrimitive.Popup.Props & Pick<ComboboxPrimitive.Positioner.Props, "align" | "sideOffset">) {
    return (
        <ComboboxPrimitive.Portal>
            <ComboboxPrimitive.Positioner align={align} sideOffset={sideOffset} className="isolate z-50">
                <ComboboxPrimitive.Popup
                    data-slot="combobox-content"
                    className={cn(
                        "bg-popover text-popover-foreground flex max-h-(--available-height) w-(--anchor-width) min-w-56 flex-col overflow-hidden rounded-xl border shadow-md outline-none",
                        className,
                    )}
                    {...props}
                />
            </ComboboxPrimitive.Positioner>
        </ComboboxPrimitive.Portal>
    );
}

function ComboboxInput({ className, ...props }: ComboboxPrimitive.Input.Props) {
    return (
        <ComboboxPrimitive.Input
            data-slot="combobox-input"
            className={cn(
                "placeholder:text-muted-foreground h-11 w-full shrink-0 border-b bg-transparent px-3 text-base outline-none md:text-sm",
                className,
            )}
            {...props}
        />
    );
}

function ComboboxEmpty({ className, ...props }: ComboboxPrimitive.Empty.Props) {
    return (
        <ComboboxPrimitive.Empty
            data-slot="combobox-empty"
            className={cn("text-muted-foreground px-3 py-6 text-center text-sm empty:hidden", className)}
            {...props}
        />
    );
}

function ComboboxList({ className, ...props }: ComboboxPrimitive.List.Props) {
    return (
        <ComboboxPrimitive.List
            data-slot="combobox-list"
            className={cn("max-h-72 overflow-y-auto overscroll-contain p-1 empty:hidden", className)}
            {...props}
        />
    );
}

function ComboboxItem({ className, children, ...props }: ComboboxPrimitive.Item.Props) {
    return (
        <ComboboxPrimitive.Item
            data-slot="combobox-item"
            className={cn(
                "data-highlighted:bg-accent data-highlighted:text-accent-foreground flex min-h-10 cursor-default items-center gap-2 rounded-md px-2 text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50",
                className,
            )}
            {...props}
        >
            {children}
            <ComboboxPrimitive.ItemIndicator className="ml-auto">
                <CheckIcon className="text-primary size-4" />
            </ComboboxPrimitive.ItemIndicator>
        </ComboboxPrimitive.Item>
    );
}

export { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger };
