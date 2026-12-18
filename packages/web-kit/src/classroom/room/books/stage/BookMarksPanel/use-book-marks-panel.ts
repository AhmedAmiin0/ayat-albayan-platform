import {
  useBookMarks,
  useBookMarksSave,
  useBookStatus,
  type LessonRing,
} from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { BookMarkRow, BookMarksPanelProps } from './BookMarksPanel.types';

const rowOf = (ring: LessonRing): BookMarkRow => ({
  id: ring.id,
  kind: ring.k,
  label: t.bookRoom.marks.row
    .replace('{page}', mushafNumber(ring.p))
    .replace('{kind}', t.mushaf.kinds[ring.k]),
  note: ring.note,
});

/**
 * The lesson's book rings for the teacher and the save to one report: the only student's, or in
 * a group lesson the one the teacher picks.
 */
export function useBookMarksPanel({ room }: BookMarksPanelProps) {
  const rings = useBookMarks(room.store);
  const save = useBookMarksSave({ rings, onSaveMarks: room.onSaveMarks, students: room.students });
  return {
    shown: useBookStatus(room.store).leads,
    title: t.bookRoom.marks.title.replace('{count}', mushafNumber(rings.length)),
    rows: rings.map(rowOf),
    empty: rings.length === 0,
    save,
  };
}
