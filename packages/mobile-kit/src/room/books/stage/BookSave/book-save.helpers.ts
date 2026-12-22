import type { LessonWord } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { mushafNumber } from '../../../mushaf/look';

const HALF = [t.bookReport.halves.sadr, t.bookReport.halves.ajuz] as const;

/** «البيت ٢، العجز، الكلمة ٣: خطأ في الحفظ»: the word counted from one for the reader. */
export const wordRow = (mark: LessonWord) => ({
  id: mark.id,
  kind: mark.k,
  label: t.bookRoom.typed.markRow
    .replace('{verse}', mushafNumber(mark.n))
    .replace('{half}', HALF[mark.h])
    .replace('{word}', mushafNumber(mark.w + 1))
    .replace('{kind}', t.mushaf.kinds[mark.k]),
});
