import { toolsForBook, useBookStatus } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import type { BookNotesProps } from './BookNotes.types';

/** The line for whoever may mark, the watching line for whoever may not, the leader's switch. */
export function useBookNotes({ room }: BookNotesProps) {
  const status = useBookStatus(room.store);
  const { color } = useTheme();
  const watching = toolsForBook(status).length === 0;
  const hint = status.leads ? t.bookRoom.hint : t.bookRoom.studentHint;
  return {
    note: { fontSize: type.size.xs, color: color.ink2 },
    line: watching ? t.bookRoom.watch : hint,
    leads: status.leads,
    studentPerm: status.studentPerm,
    allow: (on: boolean) => room.store.setStudentPerm(on),
  };
}
