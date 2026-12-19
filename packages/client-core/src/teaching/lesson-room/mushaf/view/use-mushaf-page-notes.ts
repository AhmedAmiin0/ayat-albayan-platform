import type { WordKey } from '@ab/shared';
import { compareWordKeys, type MushafPage } from '@ab/shared/mushaf';
import { useStore } from 'zustand';
import { wordTextOf } from '../pages';
import { pointedBy, type MushafStore } from '../store';
import type { PageNote } from './view.types';

const unique = (words: string[]): WordKey[] => [...new Set(words)].slice().sort(compareWordKeys);

/**
 * The words of the page on screen that carry a mark or a pointer, in mushaf order: what a
 * screen reader is told about the page, since a word inside running text is not its own element.
 */
export function useMushafPageNotes(mushaf: MushafStore, page: MushafPage | undefined): PageNote[] {
  const marks = useStore(mushaf.state, (s) => s.marks);
  const pointers = useStore(mushaf.state, (s) => s.pointers);
  const pointed = Object.values(pointers).map((p) => p.w);
  return unique([...Object.keys(marks), ...pointed]).flatMap((word) => {
    const text = wordTextOf(page, word);
    if (text === null) return [];
    const state = { ...mushaf.state.getState(), pointers };
    const pointer = pointedBy(state, { word, me: mushaf.me.identity });
    return [{ word, text, kind: marks[word] ?? null, pointer }];
  });
}
