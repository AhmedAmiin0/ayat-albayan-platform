import {
  useBookBands,
  useBookMarks,
  useBookMarksSave,
  useBookStatus,
  type LessonBand,
  type LessonRing,
} from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { BAND_SWATCH } from '@ab/web-kit/classroom/room/books/book-look';
import { MARK_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { BookMarkRow, BookMarksPanelProps } from './BookMarksPanel.types';

const labelOf = (page: number, kind: string): string =>
  t.bookRoom.marks.row.replace('{page}', mushafNumber(page)).replace('{kind}', kind);

const rowOf = (ring: LessonRing): BookMarkRow => ({
  id: ring.id,
  swatch: MARK_LOOK[ring.k],
  label: labelOf(ring.p, t.mushaf.kinds[ring.k]),
  note: ring.note,
});

const bandWord = (band: LessonBand): string =>
  t.bookRoom.band.replace('{color}', t.bookRoom.colors[band.c]);

const bandRowOf = (band: LessonBand): BookMarkRow => ({
  id: band.id,
  swatch: BAND_SWATCH[band.c],
  label: labelOf(band.p, bandWord(band)),
  note: null,
});

/**
 * The lesson's book rings and bands for the teacher and the save to one report: the only
 * student's, or in a group lesson the one the teacher picks.
 */
export function useBookMarksPanel({ room }: BookMarksPanelProps) {
  const rings = useBookMarks(room.store);
  const bands = useBookBands(room.store);
  const { onSaveMarks, students } = room;
  const save = useBookMarksSave({ rings, bands, onSaveMarks, students });
  const rows = [...rings.map(rowOf), ...bands.map(bandRowOf)];
  return {
    shown: useBookStatus(room.store).leads,
    title: t.bookRoom.marks.title.replace('{count}', mushafNumber(rows.length)),
    rows,
    empty: rows.length === 0,
    save,
  };
}
