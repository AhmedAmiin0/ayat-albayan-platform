import type { AyahKey, MarkKind, WordKey } from '@ab/shared';
import { ayahOfWord } from '@ab/shared/mushaf';
import { createStore } from 'zustand/vanilla';
import { isLeader } from '../model';
import { markOf, type MushafStore } from '../store';
import { MUSHAF_TOOLS, type MushafTool } from './mushaf-pen.schemas';
import type { MushafPen, MushafPenState, PenAccess } from './mushaf-pen.types';

const STUDENT_TOOLS: readonly MushafTool[] = ['point', 'shade'];
const NO_TOOLS: readonly MushafTool[] = [];

/** A leader has every tool, a student allowed to point has point and shade, anyone else none. */
export function toolsFor(access: PenAccess): readonly MushafTool[] {
  const lists: [boolean, readonly MushafTool[]][] = [
    [access.leads, MUSHAF_TOOLS],
    [access.canPoint, STUDENT_TOOLS],
  ];
  return lists.find(([on]) => on)?.[1] ?? NO_TOOLS;
}

type Tap = (mushaf: MushafStore, word: WordKey) => void;

const markWith =
  (kind: MarkKind): Tap =>
  (mushaf, word) =>
    markOf(mushaf.state.getState(), word) === kind ? mushaf.unmark(word) : mushaf.mark(word, kind);

const shadeAyah = (mushaf: MushafStore, ayah: AyahKey): void =>
  mushaf.shade(ayah, mushaf.state.getState().shades[ayah] !== true);

const pointAt: Tap = (mushaf, word) => {
  const mine = mushaf.state.getState().pointers[mushaf.me.identity];
  mushaf.point(mine?.w === word ? null : word);
};

const TAPS: Readonly<Record<MushafTool, Tap>> = {
  mistake: markWith('mistake'),
  tajweed: markWith('tajweed'),
  note: markWith('note'),
  shade: (mushaf, word) => shadeAyah(mushaf, ayahOfWord(word)),
  erase: (mushaf, word) => mushaf.erase(word),
  point: pointAt,
};

/** Not `erase`: that would send a shade message for every crossed word, shaded or not. */
const clearWord: Tap = (mushaf, word) => {
  const ayah = ayahOfWord(word);
  mushaf.unmark(word);
  if (mushaf.state.getState().shades[ayah] === true) mushaf.shade(ayah, false);
};

/** A slide sets what a tap would switch: a word it crosses again stays as it is. */
const SLIDES: Readonly<Record<MushafTool, Tap>> = {
  mistake: (mushaf, word) => mushaf.mark(word, 'mistake'),
  tajweed: (mushaf, word) => mushaf.mark(word, 'tajweed'),
  note: (mushaf, word) => mushaf.mark(word, 'note'),
  shade: (mushaf, word) => mushaf.shade(ayahOfWord(word), true),
  erase: clearWord,
  point: (mushaf, word) => mushaf.point(word),
};

/**
 * One viewer's pen over the page store. The store still checks every action against the
 * viewer's role, so a tool a viewer may not use changes nothing.
 */
export function createMushafPen(mushaf: MushafStore): MushafPen {
  const tool: MushafTool = isLeader(mushaf.me.role) ? 'mistake' : 'point';
  const state = createStore<MushafPenState>()(() => ({ tool }));
  return {
    state,
    pick: (next) => state.setState({ tool: next }),
    tapWord: (word) => TAPS[state.getState().tool](mushaf, word),
    slideWord: (word) => SLIDES[state.getState().tool](mushaf, word),
    tapAyah: (ayah) => shadeAyah(mushaf, ayah),
  };
}
