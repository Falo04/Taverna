import React from "react";
import { useTranslation } from "react-i18next";
import { TagColors } from "@/api/generated/endpoints.ts";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group.tsx";
import { SectionHeading } from "@/components/ui/heading.tsx";
import { TAG_DOT } from "@/utils/tag-dot.ts";
import { cn } from "@/utils/utils.ts";

/** The properties for {@link TagColorPicker} */
export type TagColorPickerProps = {
    /** The chosen colour */
    value: TagColors;
    /** Called with the newly chosen colour */
    onChange: (color: TagColors) => void;
    /** Classes for the wrapper */
    className?: string;
};

/**
 * Every tag colour as a swatch, one radio button each, under the heading "Color"
 */
export function TagColorPicker(props: TagColorPickerProps) {
    const [tg] = useTranslation();
    const id = React.useId();

    return (
        <div className={cn("flex flex-col", props.className)}>
            <SectionHeading id={id} level={3} className={"mt-0"}>
                {tg("label.color")}
            </SectionHeading>
            <RadioGroup
                aria-labelledby={id}
                value={props.value}
                onValueChange={(color) => props.onChange(color as TagColors)}
                className={"flex flex-wrap gap-3 p-1"}
            >
                {Object.values(TagColors).map((color) => (
                    <RadioGroupItem
                        key={color}
                        value={color}
                        aria-label={color}
                        title={color}
                        className={
                            "data-checked:ring-primary relative size-8 border-0 bg-transparent shadow-none data-checked:ring-2 dark:bg-transparent [&_svg]:hidden"
                        }
                    >
                        <span aria-hidden className={cn("absolute inset-2 rounded-full", TAG_DOT[color])} />
                    </RadioGroupItem>
                ))}
            </RadioGroup>
        </div>
    );
}
