import * as React from "react";
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import type { VariantProps } from "class-variance-authority";

import { toggleVariants } from "@/components/ui/toggle";
import { cn } from "@/utils/utils";

const ToggleGroupContext = React.createContext<VariantProps<typeof toggleVariants>>({
    size: "default",
    variant: "default",
});

function ToggleGroup({
    className,
    variant,
    size,
    children,
    ...props
}: ToggleGroupPrimitive.Props & VariantProps<typeof toggleVariants>) {
    return (
        <ToggleGroupPrimitive
            data-slot="toggle-group"
            data-variant={variant}
            data-size={size}
            className={cn(
                "group/toggle-group flex w-fit items-center rounded-md data-[variant=outline]:shadow-xs",
                "data-[variant=segmented]:bg-muted data-[variant=segmented]:gap-1 data-[variant=segmented]:rounded-[14px] data-[variant=segmented]:p-1",
                className,
            )}
            {...props}
        >
            <ToggleGroupContext.Provider value={{ variant, size }}>{children}</ToggleGroupContext.Provider>
        </ToggleGroupPrimitive>
    );
}

function ToggleGroupItem({
    className,
    children,
    variant,
    size,
    ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
    const context = React.useContext(ToggleGroupContext);
    const itemVariant = context.variant ?? variant;

    return (
        <TogglePrimitive
            data-slot="toggle-group-item"
            data-variant={itemVariant}
            data-size={context.size ?? size}
            className={cn(
                toggleVariants({ variant: itemVariant, size: context.size ?? size }),
                itemVariant !== "segmented" &&
                    "min-w-0 flex-1 shrink-0 rounded-none shadow-none first:rounded-l-md last:rounded-r-md focus:z-10 focus-visible:z-10 data-[variant=outline]:border-l-0 data-[variant=outline]:first:border-l",
                itemVariant === "segmented" && "flex-1",
                className,
            )}
            {...props}
        >
            {children}
        </TogglePrimitive>
    );
}

export { ToggleGroup, ToggleGroupItem };
