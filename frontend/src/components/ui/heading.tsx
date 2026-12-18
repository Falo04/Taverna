import React from "react";
import { cn } from "@/utils/utils";

type HeadingProps = {
    level?: 1 | 2 | 3 | 4 | 5 | 6;
} & React.ComponentPropsWithoutRef<"h1" | "h2" | "h3" | "h4" | "h5" | "h6">;

export function Heading({ className, level = 1, ...props }: HeadingProps) {
    const Element: `h${typeof level}` = `h${level}`;

    return <Element {...props} className={cn("text-foreground font-serif text-2xl/8 font-semibold", className)} />;
}

export function Subheading({ className, level = 2, ...props }: HeadingProps) {
    const Element: `h${typeof level}` = `h${level}`;

    return <Element {...props} className={cn("text-foreground font-serif text-lg/7 font-semibold", className)} />;
}

/** The small muted heading above a group of fields, settings rows or navigation entries */
export function SectionHeading({ className, level = 2, ...props }: HeadingProps) {
    const Element: `h${typeof level}` = `h${level}`;

    return (
        <Element {...props} className={cn("text-muted-foreground mt-8 mb-2 px-1 text-[13px] font-medium", className)} />
    );
}
