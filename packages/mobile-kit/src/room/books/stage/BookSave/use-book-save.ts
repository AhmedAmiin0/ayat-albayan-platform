import { useBookBands, useBookMarks, useBookMarksSave, useBookStatus } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { mushafNumber } from '../../../mushaf/look';
import { saveView } from '../../../mushaf/panel/MarksList';
import type { BookSaveProps } from './BookSave.types';

/** The leader's save of the lesson's rings and bands to one student's report. */
export function useBookSave({ room }: BookSaveProps) {
  const rings = useBookMarks(room.store);
  const bands = useBookBands(room.store);
  const { onSaveMarks, students } = room;
  const save = useBookMarksSave({ rings, bands, onSaveMarks, students });
  return {
    shown: useBookStatus(room.store).leads && save.canSave,
    title: t.bookRoom.marks.title.replace('{count}', mushafNumber(rings.length + bands.length)),
    ...saveView(save),
  };
}
