import type { WordKey } from '@ab/shared';
import { useStore } from 'zustand';
import type { MushafWordView } from '../model';
import { isShaded, markOf, pointedBy } from './mushaf-selectors';
import type { MushafStore } from './mushaf-store.types';

/**
 * One word's mark, shading and pointer. Each part is selected as a primitive, so a change to
 * another word leaves this one's component alone (docs/73: a mark re-renders only its word).
 */
export function useMushafWord(mushaf: MushafStore, word: WordKey): MushafWordView {
  const mark = useStore(mushaf.state, (s) => markOf(s, word));
  const shaded = useStore(mushaf.state, (s) => isShaded(s, word));
  const pointer = useStore(mushaf.state, (s) => pointedBy(s, { word, me: mushaf.me.identity }));
  return { mark, shaded, pointer };
}
