import type { MarkKind, WordLocator } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import { isLeader } from '../../../mushaf';
import { marksOnWord, type BookStore } from '../../store';
import type { BookTool } from './book-pen.schemas';
import type { BookPen, BookPenState } from './book-pen.types';
import { isOffTyped, typedToolOf } from './word-pen';

/** The word's whole-word mark of this kind, put now unless it carries one. */
function setOnce(store: BookStore, at: WordLocator, k: MarkKind): string | null {
  const had = marksOnWord(store.state.getState(), at).find(([, m]) => m.l === null && m.k === k);
  return had?.[0] ?? store.markWord({ ...at, k });
}

const clearWord = (store: BookStore, at: WordLocator): void =>
  marksOnWord(store.state.getState(), at).forEach(([id]) => store.unmark(id));

const nothing = () => null;

interface Slide {
  store: BookStore;
  at: WordLocator;
  /** One letter is wanted, which a slide cannot name. */
  letters: boolean;
}

/** The mark whose note may open when the slide ends; null for every tool but the note. */
type Slider = (slide: Slide) => string | null;

const marks =
  (k: MarkKind): Slider =>
  ({ store, at, letters }) => {
    const id = letters ? null : setOnce(store, at, k);
    return k === 'note' ? id : null;
  };

const SLIDES: Readonly<Record<BookTool, Slider>> = {
  highlight: nothing,
  point: nothing,
  mistake: marks('mistake'),
  tajweed: marks('tajweed'),
  note: marks('note'),
  erase: ({ store, at }) => {
    clearWord(store, at);
    return null;
  },
};

/**
 * A student's slide needs a tool they picked, and their eraser only taps, so one gesture cannot
 * clear the teacher's marks (docs/82 §5).
 */
const mayNotSlide = (store: BookStore, tool: BookTool): boolean =>
  !isLeader(store.me.role) && (isOffTyped(tool) || tool === 'erase');

/** The pen's slide over a typed page's words: each is set as it is crossed. */
export function wordSlide(
  store: BookStore,
  pen: StoreApi<BookPenState>,
): Pick<BookPen, 'slideWord' | 'slideEnd'> {
  let noteFor: string | null = null;
  return {
    slideWord: (at) => {
      const { tool, letters } = pen.getState();
      if (mayNotSlide(store, tool)) return;
      noteFor = SLIDES[typedToolOf(tool)]({ store, at, letters });
    },
    slideEnd: () => {
      if (noteFor !== null) pen.setState({ noteFor });
      noteFor = null;
    },
  };
}
