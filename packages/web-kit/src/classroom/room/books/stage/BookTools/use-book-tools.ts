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

const keepTool = (tool: BookTool): BookTool | null => tool;

/** The kind picker for whoever may mark, the teacher's permission switch and the note field. */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  const typed = status.book?.typed === true;
  const tool = useBookTool(pen);
  const slides = slidesOnWords(tool, useBookLetters(pen));
  const hints = typed ? t.bookRoom.typed : t.bookRoom;
  return {
    titleId: useId(),
    // A typed book's marks are words: no highlighter, no pointer (docs/74 Phase 2).
    tools: typed ? typedToolsForBook(status) : toolsForBook(status),
    typed,
    picked: (typed ? typedToolShown : keepTool)(tool, status.leads),
    noteFor: useBookNoteFor(pen),
    slides: typed && status.leads && slides,
    hint: status.leads ? hints.hint : hints.studentHint,
  };
}
