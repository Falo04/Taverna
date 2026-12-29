/**
 * Count by how many characters a text exceeds a limit of the backend's `MaxStr`, which counts UTF-8 bytes ("ü" is 2)
 *
 * @param text the text to check
 * @param maxBytes the most bytes the text may have
 * @returns how many characters at the end of the text don't fit, 0 if the whole text does
 */
export function charactersOver(text: string, maxBytes: number): number {
    const encoder = new TextEncoder();
    const characters = Array.from(text);
    let bytes = 0;
    const firstOver = characters.findIndex((character) => (bytes += encoder.encode(character).length) > maxBytes);
    return firstOver === -1 ? 0 : characters.length - firstOver;
}
