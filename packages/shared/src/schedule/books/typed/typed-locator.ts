import type { TypedBook } from './typed-book.schemas';
import type { LetterParts, WordLocator } from './typed.types';

// docs/74 Phase 2: a mark names a word by verse, half and word index, and optionally a letter by
// its index among the word's base letters. Tashkeel (combining marks) never counts as a letter.

const MARK = /\p{Mn}/u;

export const wordsOf = (half: string): string[] => half.split(' ');

/** The start of each base letter in `word`, in UTF-16 units. */
function letterStarts(word: string): number[] {
  const starts: number[] = [];
  [...word].reduce((at, ch) => {
    if (!MARK.test(ch)) starts.push(at);
    return at + ch.length;
  }, 0);
  return starts;
}

export const baseLetterCount = (word: string): number => letterStarts(word).length;

/** `word` cut around base letter `l`; null when the word has no such letter. */
export function letterParts(word: string, l: number): LetterParts | null {
  const starts = letterStarts(word);
  const start = starts[l];
  if (start === undefined) return null;
  const end = starts[l + 1] ?? word.length;
  return { before: word.slice(0, start), letter: word.slice(start, end), after: word.slice(end) };
}

/** The word a locator names in this version of the book; null when it holds none there. */
export function locatorWord(book: TypedBook, at: WordLocator): string | null {
  const verse = book.chapters.flatMap((c) => c.verses).find((v) => v.n === at.n);
  const half = at.h === 0 ? verse?.sadr : verse?.ajuz;
  return half === undefined ? null : (wordsOf(half)[at.w] ?? null);
}
