import type { Units } from "@/api/generated/endpoints.ts";

/** The translation key (namespace `recipe`) of each unit, to call with the amount as `count` for its plural */
export const UNIT_LABEL_KEY: Record<Units, string> = {
    Gram: "label.unit-gram",
    Kilogram: "label.unit-kilogram",
    Milliliter: "label.unit-milliliter",
    Liter: "label.unit-liter",
    Teaspoon: "label.unit-teaspoon",
    Tablespoon: "label.unit-tablespoon",
    Cup: "label.unit-cup",
    Pinch: "label.unit-pinch",
    Bunch: "label.unit-bunch",
    Clove: "label.unit-clove",
    Can: "label.unit-can",
    Pack: "label.unit-pack",
    Sprig: "label.unit-sprig",
    Stalk: "label.unit-stalk",
};

/** An amount as the API takes it: a number, a range or nothing */
export type ParsedAmount = {
    /** The amount, `null` if none was given */
    amount: number | null;
    /** The upper end of a range, `null` if the amount is no range */
    upperAmount: number | null;
};

const VULGAR_FRACTIONS: Record<string, number> = {
    "½": 1 / 2,
    "⅓": 1 / 3,
    "⅔": 2 / 3,
    "¼": 1 / 4,
    "¾": 3 / 4,
    "⅕": 1 / 5,
    "⅖": 2 / 5,
    "⅗": 3 / 5,
    "⅘": 4 / 5,
    "⅙": 1 / 6,
    "⅚": 5 / 6,
    "⅛": 1 / 8,
    "⅜": 3 / 8,
    "⅝": 5 / 8,
    "⅞": 7 / 8,
};

/**
 * Read an amount as typed into the recipe form: `2`, `0,5`, `0.5`, `1/2`, `1 1/2`, `½`, a range `2-3` of those, or
 * nothing
 *
 * @param text what was typed
 * @returns the amount, or `undefined` if the text is no amount, is not above 0 or is a range that doesn't go up
 */
export function parseAmount(text: string): ParsedAmount | undefined {
    if (text.trim().length === 0) return { amount: null, upperAmount: null };

    const readNumber = (part: string) => {
        if (/^\d+(?:[.,]\d+)?$/.test(part)) return Number(part.replace(",", "."));
        const fraction = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(part);
        if (fraction) return Number(fraction[1] ?? 0) + Number(fraction[2]) / Number(fraction[3]);
        const vulgar = /^(\d*)\s*(\S)$/.exec(part);
        if (vulgar && vulgar[2] in VULGAR_FRACTIONS) return Number(vulgar[1]) + VULGAR_FRACTIONS[vulgar[2]];
        return undefined;
    };

    const numbers = text
        .trim()
        .split(/\s*[-–]\s*/)
        .map(readNumber);
    if (numbers.length > 2 || numbers.some((n) => n === undefined || !Number.isFinite(n) || n <= 0)) return undefined;

    const [amount, upperAmount] = numbers as Array<number>;
    if (upperAmount !== undefined && upperAmount <= amount) return undefined;
    return { amount, upperAmount: upperAmount ?? null };
}

/**
 * Write an amount in the number format of `language`, with at most 2 decimals and a range as "4–5"
 *
 * Without grouping, so {@link parseAmount} reads the text back. An amount too small for 2 decimals keeps its first
 * digit instead of turning into 0. A range whose ends read the same is written as one number.
 *
 * @param amount the amount, nothing is written without one
 * @param upperAmount the upper end of a range
 * @param language the language whose number format is used
 * @returns the amount as text, empty without an amount
 */
export function formatAmount(
    amount: number | null | undefined,
    upperAmount: number | null | undefined,
    language: string,
): string {
    if (amount === null || amount === undefined) return "";
    const write = (n: number) =>
        new Intl.NumberFormat(language, {
            useGrouping: false,
            ...(n < 0.005 ? { maximumSignificantDigits: 1 } : { maximumFractionDigits: 2 }),
        }).format(n);
    const lower = write(amount);
    const upper = upperAmount === null || upperAmount === undefined ? lower : write(upperAmount);
    return lower === upper ? lower : `${lower}–${upper}`;
}
