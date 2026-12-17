import { toolsForBook, useBookNoteFor, useBookStatus, useBookTool } from '@ab/client-core/books';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookToolsProps } from './BookTools.types';

/** The kind picker for whoever may mark, the teacher's permission switch and the note field. */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  return {
    titleId: useId(),
    tools: toolsForBook(status.canMark),
    picked: useBookTool(pen),
    noteFor: useBookNoteFor(pen),
    leads: status.leads,
    hint: status.leads ? t.bookRoom.hint : t.bookRoom.studentHint,
    studentPerm: status.studentPerm,
    words: { on: t.mushaf.perms.on, off: t.mushaf.perms.off },
    allow: (on: boolean) => room.store.setStudentPerm(on),
  };
}
