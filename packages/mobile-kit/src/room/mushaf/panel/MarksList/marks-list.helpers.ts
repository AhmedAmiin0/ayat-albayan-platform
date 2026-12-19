import { wordTextOf, type MarkedWord } from '@ab/client-core/mushaf';
import { surahName } from '@ab/shared';
import { wordParts, type MushafPage } from '@ab/shared/mushaf';
import { z } from 'zod';
import { t } from '../../../../lib/i18n/i18n';
import { locale } from '../../../../lib/i18n/locale';
import { mushafNumber } from '../../look';
import type { MarkRow, ReportSave } from './MarksList.types';

const M = t.mushaf.marks;

/** A word off the page on screen is named by its surah; the verse follows in the row label. */
export function rowOf(mark: MarkedWord, page: MushafPage | undefined): MarkRow {
  const [surah, ayah] = wordParts(mark.word);
  return {
    word: mark.word,
    kind: mark.kind,
    text: wordTextOf(page, mark.word) ?? surahName(surah, locale),
    label: M.row.replace('{kind}', t.mushaf.kinds[mark.kind]).replace('{ayah}', mushafNumber(ayah)),
  };
}

const saveStatus = z.enum(['idle', 'pending', 'success', 'error']);

const SAVE_NOTE = z.record(saveStatus, z.string()).readonly().decode({
  idle: '',
  pending: M.saving,
  success: M.saved,
  error: M.failed,
});

/** The save's picker, button and status line, as the marks list and the book save show them. */
export const saveView = (save: ReportSave) => ({
  canSave: save.canSave,
  pick: save.choices,
  studentId: save.studentId ?? '',
  setStudent: save.setStudent,
  busy: save.busy,
  disabled: save.empty,
  note: SAVE_NOTE[save.status],
  save: save.save,
});
