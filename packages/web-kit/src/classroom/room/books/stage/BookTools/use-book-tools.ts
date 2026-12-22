import {
  toolsForBook,
  typedToolsForBook,
  useBookNoteFor,
  useBookStatus,
  useBookTool,
} from '@ab/client-core/books';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookToolsProps } from './BookTools.types';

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
    picked: useBookTool(pen),
    noteFor: useBookNoteFor(pen),
    hint: status.leads ? hints.hint : hints.studentHint,
  };
}
