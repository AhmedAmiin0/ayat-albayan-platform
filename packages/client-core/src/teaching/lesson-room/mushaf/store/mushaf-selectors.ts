import { type MarkKind, type WordKey } from '@ab/shared';
import { ayahOfWord, compareWordKeys } from '@ab/shared/mushaf';
import type { MarkedWord, MushafPointer, MushafState, PointedBy } from '../model';

export const markOf = (state: MushafState, word: WordKey): MarkKind | null =>
  state.marks[word] ?? null;

export const isShaded = (state: MushafState, word: WordKey): boolean =>
  state.shades[ayahOfWord(word)] === true;

type Entry = [string, MushafPointer];

/**
 * Who points at `word`, as the page shows it: this viewer first, then a leader, then anyone.
 */
export function pointedBy(state: MushafState, at: { word: WordKey; me: string }): PointedBy | null {
  const here = Object.entries(state.pointers).filter(([, p]) => p.w === at.word);
  const ranks: [PointedBy, (e: Entry) => boolean][] = [
    ['me', ([who]) => who === at.me],
    ['teacher', ([, p]) => p.lead],
    ['other', () => true],
  ];
  return ranks.find(([, test]) => here.some(test))?.[0] ?? null;
}

/** The lesson's marks in mushaf order (the marks list and the report). */
export const markedWords = (marks: MushafState['marks']): MarkedWord[] =>
  Object.entries(marks)
    .map(([word, kind]) => ({ word, kind, ayah: ayahOfWord(word) }))
    .toSorted((a, b) => compareWordKeys(a.word, b.word));
