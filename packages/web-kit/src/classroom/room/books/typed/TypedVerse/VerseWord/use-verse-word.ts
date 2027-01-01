import { createBookStore, letterRuns, useBookStatus, useWordMarks } from '@ab/client-core/books';
import type { VerseWordProps } from './VerseWord.types';
import { verseWordView } from './verse-word.helpers';

// The reader has no room: its words subscribe to an empty store that never changes.
const READER_STORE = createBookStore({ identity: 'reader', role: null });

/** One word: subscribed to its own marks only (docs/73's render budget). */
export function useVerseWord({ marking, at, text }: VerseWordProps) {
  const store = marking?.room.store ?? READER_STORE;
  const marks = useWordMarks(store, at);
  const status = useBookStatus(store);
  const view = verseWordView({ at, text, marks });
  return {
    ...view,
    runs: letterRuns(text, marks.letters).map((run, i) => ({
      key: `${i}:${run.k ?? ''}`,
      text: run.text,
      className: view.runClass(run.k),
    })),
    tappable: marking !== null,
    canTap: status.canMark,
    tap: () => marking?.pen.tapWord(at),
  };
}
