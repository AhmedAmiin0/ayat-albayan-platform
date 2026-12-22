import {
  useBookBands,
  useBookMarks,
  useBookMarksSave,
  useBookStatus,
  useBookWords,
} from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { mushafNumber } from '../../../mushaf/look';
import { saveView } from '../../../mushaf/panel/MarksList';
import { wordRow } from './book-save.helpers';
import type { BookSaveProps } from './BookSave.types';

/** The leader's save of the lesson's rings, bands and typed book words to one student's report. */
export function useBookSave({ room }: BookSaveProps) {
  const rings = useBookMarks(room.store);
  const bands = useBookBands(room.store);
  const words = useBookWords(room.store);
  const { onSaveMarks, students } = room;
  const save = useBookMarksSave({ rings, bands, words, onSaveMarks, students });
  const count = rings.length + bands.length + words.length;
  return {
    shown: useBookStatus(room.store).leads && save.canSave,
    title: t.bookRoom.marks.title.replace('{count}', mushafNumber(count)),
    rows: words.map(wordRow),
    ...saveView(save),
  };
}
