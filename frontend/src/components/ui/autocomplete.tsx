import { Autocomplete as AutocompletePrimitive } from "@base-ui/react/autocomplete";

import { cn } from "@/utils/utils";

const Autocomplete = AutocompletePrimitive.Root;

const AutocompleteCollection = AutocompletePrimitive.Collection;

function AutocompleteInput({ className, ...props }: AutocompletePrimitive.Input.Props) {
    return (
        <AutocompletePrimitive.Input
            data-slot="autocomplete-input"
            className={cn(
                "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 h-9 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50",
                className,
            )}
            {...props}
        />
    );
}

function AutocompleteContent({
    className,
    align = "end",
    sideOffset = 6,
    ...props
}: AutocompletePrimitive.Popup.Props & Pick<AutocompletePrimitive.Positioner.Props, "align" | "sideOffset">) {
    return (
        <AutocompletePrimitive.Portal>
            <AutocompletePrimitive.Positioner align={align} sideOffset={sideOffset} className="isolate z-50">
                <AutocompletePrimitive.Popup
                    data-slot="autocomplete-content"
                    className={cn(
                        "bg-popover text-popover-foreground flex max-h-(--available-height) w-(--anchor-width) flex-col overflow-hidden rounded-xl border shadow-md",
                        className,
                    )}
                    {...props}
                />
            </AutocompletePrimitive.Positioner>
        </AutocompletePrimitive.Portal>
    );
}

function AutocompleteEmpty({ className, ...props }: AutocompletePrimitive.Empty.Props) {
    return (
        <AutocompletePrimitive.Empty
            data-slot="autocomplete-empty"
            className={cn("text-muted-foreground px-3 py-6 text-center text-sm empty:hidden", className)}
            {...props}
        />
    );
}

function AutocompleteList({ className, ...props }: AutocompletePrimitive.List.Props) {
    return (
        <AutocompletePrimitive.List
            data-slot="autocomplete-list"
            className={cn("max-h-96 overflow-y-auto overscroll-contain p-1 empty:hidden", className)}
            {...props}
        />
    );
}

function AutocompleteGroup(props: AutocompletePrimitive.Group.Props) {
    return <AutocompletePrimitive.Group data-slot="autocomplete-group" {...props} />;
}

function AutocompleteGroupLabel({ className, ...props }: AutocompletePrimitive.GroupLabel.Props) {
    return (
        <AutocompletePrimitive.GroupLabel
            data-slot="autocomplete-group-label"
            className={cn("text-muted-foreground px-2 pt-2 pb-1 text-xs font-medium", className)}
            {...props}
        />
    );
}

function AutocompleteItem({ className, ...props }: AutocompletePrimitive.Item.Props) {
    return (
        <AutocompletePrimitive.Item
            data-slot="autocomplete-item"
            className={cn(
                "data-highlighted:bg-accent data-highlighted:text-accent-foreground flex h-9 cursor-default items-center gap-2 rounded-md px-2 text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
                className,
            )}
            {...props}
        />
    );
}

export {
    Autocomplete,
    AutocompleteCollection,
    AutocompleteContent,
    AutocompleteEmpty,
    AutocompleteGroup,
    AutocompleteGroupLabel,
    AutocompleteInput,
    AutocompleteItem,
    AutocompleteList,
};
