import type { MarkKind, WordLocator } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import { isLeader } from '../../../mushaf';
import type { BookStore } from '../../store';
import type { BookTool } from './book-pen.schemas';
import type { BookPenState } from './book-pen.types';

// docs/74 Phase 2: on a typed book a tap names a word, and with letters on, one of its letters.

/** A typed page has words, not an image: no highlighter band, no pointer spot. */
const OFF_TYPED = new Set<BookTool>(['highlight', 'point']);

const isOffTyped = (tool: BookTool): boolean => OFF_TYPED.has(tool);

export const typedTools = (tools: readonly BookTool[]): BookTool[] =>
  tools.filter((tool) => !isOffTyped(tool));

interface WordTap {
  store: BookStore;
  pen: StoreApi<BookPenState>;
  at: WordLocator;
  l?: number;
}

type Tap = (tap: WordTap) => void;

const markOf =
  (k: MarkKind): Tap =>
  ({ store, pen, at, l }) => {
    const id = store.markWord({ ...at, ...(l !== undefined && { l }), k });
    if (k === 'note') pen.setState({ noteFor: id });
  };

const nothing: Tap = () => undefined;

const WORD_TAPS: Readonly<Record<BookTool, Tap>> = {
  highlight: nothing,
  point: nothing,
  mistake: markOf('mistake'),
  tajweed: markOf('tajweed'),
  note: markOf('note'),
  erase: ({ store, at }) => store.eraseWord(at),
};

/** Tools that mark: with letters on, they open the letter choice first. */
const MARKS = new Set<BookTool>(['mistake', 'tajweed', 'note']);

const openLetters: Tap = ({ pen, at }) => pen.setState({ letterFor: at });

/**
 * The tool a typed page works with now, for the panel, a tap, a slide and the letter choice alike
 * (docs/82 §5). A tool it does not offer (left from a PDF page) is a leader's mistake; a student
 * has none until they pick one.
 */
export const typedToolShown = (tool: BookTool, leads: boolean): BookTool | null => {
  const leftover = leads ? 'mistake' : null;
  return isOffTyped(tool) ? leftover : tool;
};

const toolNow = (store: BookStore, pen: StoreApi<BookPenState>): BookTool | null =>
  typedToolShown(pen.getState().tool, isLeader(store.me.role));

/** With letters on a slide names no letter, so only the eraser still works on what it crosses. */
export const slidesOnWords = (tool: BookTool, letters: boolean): boolean =>
  !letters || tool === 'erase';

export function tapWord(store: BookStore, pen: StoreApi<BookPenState>, at: WordLocator): void {
  const { letters } = pen.getState();
  const tool = toolNow(store, pen);
  if (tool === null) return;
  const run = letters && MARKS.has(tool) ? openLetters : WORD_TAPS[tool];
  run({ store, pen, at });
}

export function pickLetter(store: BookStore, pen: StoreApi<BookPenState>, l: number): void {
  const { letterFor } = pen.getState();
  const tool = toolNow(store, pen);
  pen.setState({ letterFor: null });
  if (letterFor !== null && tool !== null) WORD_TAPS[tool]({ store, pen, at: letterFor, l });
}
