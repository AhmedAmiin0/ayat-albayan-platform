import {
  toolsForBook,
  slidesOnWords,
  typedToolShown,
  typedToolsForBook,
  useBookLetters,
  useBookNoteFor,
  useBookStatus,
  useBookTool,
  type BookTool,
} from '@ab/client-core/books';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookToolsProps } from './BookTools.types';

interface Picked {
  leads: boolean;
  canMark: boolean;
  tool: BookTool;
  letters: boolean;
}

/** A PDF page's marks are rings, bands and a pointer. */
const pdfPanel = ({ tool, ...who }: Picked) => ({
  tools: toolsForBook(who),
  picked: tool,
  slides: false,
  hints: t.bookRoom,
});

/** A typed book's marks are words: no highlighter, no pointer (docs/74 Phase 2). */
const typedPanel = ({ tool, letters, ...who }: Picked) => ({
  tools: typedToolsForBook(who),
  picked: typedToolShown(tool, who.leads),
  slides: who.leads && slidesOnWords(tool, letters),
  hints: t.bookRoom.typed,
});

/** The kind picker for whoever may mark, the teacher's permission switch and the note field. */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  const typed = status.book?.typed === true;
  const { leads, canMark } = status;
  const now = { leads, canMark, tool: useBookTool(pen), letters: useBookLetters(pen) };
  const { hints, ...panel } = typed ? typedPanel(now) : pdfPanel(now);
  return {
    titleId: useId(),
    ...panel,
    typed,
    noteFor: useBookNoteFor(pen),
    hint: leads ? hints.hint : hints.studentHint,
  };
}
