import { useBookLetters, useBookStatus } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import { toolKindOf } from '../tool-kind';
import type { BookNotesProps } from './BookNotes.types';

/**
 * The line for whoever may mark, the watching line for whoever may not, a typed book's letters
 * switch (docs/74 Phase 2) and the leader's switch.
 */
export function useBookNotes({ room, pen }: BookNotesProps) {
  const status = useBookStatus(room.store);
  const { color } = useTheme();
  const { tools, hint, letters } = toolKindOf(status);
  // Nothing marked in a meeting reaches a report (docs/82).
  const meeting = room.access?.target.kind === 'meeting';
  const watchLine = meeting ? t.bookRoom.watchMeeting : t.bookRoom.watch;
  return {
    note: { fontSize: type.size.xs, color: color.ink2 },
    line: tools.length === 0 ? watchLine : hint,
    letters,
    lettersOn: useBookLetters(pen),
    setLetters: (on: boolean) => pen.setLetters(on),
    leads: status.leads,
    studentPerm: status.studentPerm,
    allow: (on: boolean) => room.store.setStudentPerm(on),
  };
}
