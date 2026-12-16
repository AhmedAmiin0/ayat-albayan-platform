import type { Verse } from './text.types.ts';

/**
 * Ayahs where the word dataset writes two source tokens as one word (`s:a` → 1-based word): its
 * numbering keys every mark (docs/73), so the pair becomes one word with the inner space kept.
 */
export const JOINED_WORDS: ReadonlyMap<string, number> = new Map([
  ['15:7', 1],
  ['27:20', 4],
  ['36:22', 1],
]);

export function joinPairs(v: Verse): string[] {
  const word = JOINED_WORDS.get(`${v.s}:${v.a}`);
  if (word === undefined) return v.tokens;
  const [first, second] = v.tokens.slice(word - 1, word + 1);
  if (first === undefined || second === undefined) {
    throw new Error(`${v.s}:${v.a} has no pair to join at word ${word}`);
  }
  return [...v.tokens.slice(0, word - 1), `${first} ${second}`, ...v.tokens.slice(word + 1)];
}
