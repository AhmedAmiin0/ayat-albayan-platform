import {
  toolsForBook,
  typedToolOf,
  typedToolsForBook,
  useBookNoteFor,
  useBookStatus,
  useBookTool,
  type BookTool,
} from '@ab/client-core/books';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookToolsProps } from './BookTools.types';

const keepTool = (tool: BookTool): BookTool => tool;

/** The kind picker for whoever may mark, the teacher's permission switch and the note field. */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  const typed = status.book?.typed === true;
  const hints = typed ? t.bookRoom.typed : t.bookRoom;
  return {
    titleId: useId(),
    // A typed book's marks are words: no highlighter, no pointer (docs/74 Phase 2).
    tools: typed ? typedToolsForBook(status) : toolsForBook(status),
    typed,
    // A tool left from a PDF page shows, and taps, as a mistake on a typed book.
    picked: (typed ? typedToolOf : keepTool)(useBookTool(pen)),
    noteFor: useBookNoteFor(pen),
    // A student's eraser does not slide, so the line about it is the leader's.
    slides: typed && status.leads,
    hint: status.leads ? hints.hint : hints.studentHint,
  };
}
