import { describe, expect, it } from "vitest";
import { charactersOver } from "./text-limit.ts";

describe("charactersOver", () => {
    it.each([
        ["an empty text", "", 5, 0],
        ["a text of exactly the limit", "abcde", 5, 0],
        ["one character more", "abcdef", 5, 1],
        ["umlauts that fit as characters but not as bytes", "üüüü", 5, 2],
        ["an umlaut that only fits in part", "abcdü", 5, 1],
        ["an emoji as one character", "abc😀", 5, 1],
    ])("counts %s", (_, text, maxBytes, over) => {
        expect(charactersOver(text, maxBytes)).toBe(over);
    });
});
