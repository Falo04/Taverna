import React from "react";
import { cn } from "@/utils/utils";

export function Text({ className, ...props }: React.ComponentPropsWithoutRef<"p">) {
    return (
        <p data-slot="text" {...props} className={cn("text-muted-foreground text-sm/6 sm:text-base/6", className)} />
    );
}

export function ErrorMessage({ className, ...props }: React.ComponentPropsWithoutRef<"p">) {
    return <p data-slot="text" {...props} className={cn("text-destructive text-sm text-nowrap", className)} />;
}
