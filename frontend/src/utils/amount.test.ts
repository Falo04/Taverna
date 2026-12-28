import { describe, expect, it } from "vitest";
import { formatAmount, parseAmount } from "./amount.ts";

describe("parseAmount", () => {
    it.each([
        ["2", 2],
        ["0,5", 0.5],
        ["0.5", 0.5],
        ["1/2", 0.5],
        ["1 1/2", 1.5],
        ["½", 0.5],
        ["1½", 1.5],
        ["1 ¾", 1.75],
        [" 200 ", 200],
    ])("reads %j as %d", (text, amount) => {
        expect(parseAmount(text)).toEqual({ amount, upperAmount: null });
    });

    it.each([
        ["2-3", 2, 3],
        ["4 - 5", 4, 5],
        ["4–5", 4, 5],
        ["1/2-1", 0.5, 1],
    ])("reads the range %j", (text, amount, upperAmount) => {
        expect(parseAmount(text)).toEqual({ amount, upperAmount });
    });

    it("reads nothing as no amount", () => {
        expect(parseAmount("")).toEqual({ amount: null, upperAmount: null });
        expect(parseAmount("   ")).toEqual({ amount: null, upperAmount: null });
    });

    it.each(["abc", "2 g", "0", "0,0", "1/0", "-2", "2-", "3-2", "2-2", "1,2,3", "1/2/3", "2-3-4", "½½"])(
        "rejects %j",
        (text) => {
            expect(parseAmount(text)).toBeUndefined();
        },
    );
});

describe("formatAmount", () => {
    it.each([
        [0.5, null, "de", "0,5"],
        [0.5, null, "en", "0.5"],
        [200, null, "de", "200"],
        [1500, null, "de", "1500"],
        [1 / 3, null, "de", "0,33"],
        [2.346, null, "en", "2.35"],
        [4, 5, "de", "4–5"],
        [0.25, 0.5, "en", "0.25–0.5"],
    ])("writes %d to %j in %s as %j", (amount, upperAmount, language, text) => {
        expect(formatAmount(amount, upperAmount, language)).toBe(text);
    });

    it("never writes a very small amount as 0", () => {
        expect(formatAmount(0.004, null, "de")).toBe("0,004");
        expect(formatAmount(0.0001, 0.002, "en")).toBe("0.0001–0.002");
    });

    it("writes a range whose ends read the same as one number", () => {
        expect(formatAmount(1.001, 1.004, "en")).toBe("1");
    });

    it("writes nothing without an amount", () => {
        expect(formatAmount(null, null, "de")).toBe("");
        expect(formatAmount(undefined, undefined, "en")).toBe("");
    });

    it("is read back by parseAmount", () => {
        expect(parseAmount(formatAmount(1500, null, "de"))).toEqual({ amount: 1500, upperAmount: null });
        expect(parseAmount(formatAmount(4, 5.5, "de"))).toEqual({ amount: 4, upperAmount: 5.5 });
    });
});
