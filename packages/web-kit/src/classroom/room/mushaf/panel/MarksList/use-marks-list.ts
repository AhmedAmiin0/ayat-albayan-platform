import { useMarksSave, wordTextOf, type MarkedWord } from '@ab/client-core/mushaf';
import { surahName } from '@ab/shared';
import { wordParts, type MushafPage } from '@ab/shared/mushaf';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { MarkRow, MarksListProps } from './MarksList.types';

const M = t.mushaf.marks;

/** A word off the page on screen is named by its surah, the verse follows in the row label. */
function rowOf(mark: MarkedWord, page: MushafPage | undefined): MarkRow {
  const [surah, ayah] = wordParts(mark.word);
  const label = M.row.replace('{kind}', t.mushaf.kinds[mark.kind]);
  return {
    word: mark.word,
    kind: mark.kind,
    text: wordTextOf(page, mark.word) ?? surahName(surah, locale),
    label: label.replace('{ayah}', mushafNumber(ayah)),
  };
}

const NOTE = { idle: '', pending: M.saving, success: M.saved, error: M.failed } as const;

/**
 * The lesson's marks in mushaf order and, for the lesson teacher, the save to one report: the
 * only student's, or in a group lesson the student the teacher picks (marks are not per student).
 */
export function useMarksList({ room, page }: MarksListProps) {
  const save = useMarksSave(room);
  return {
    titleId: useId(),
    pickName: useId(),
    title: M.title.replace('{count}', mushafNumber(save.marks.length)),
    rows: save.marks.map((m) => rowOf(m, page)),
    canSave: save.canSave,
    pick: save.choices,
    studentId: save.studentId,
    setStudent: save.setStudent,
    saveDisabled: save.empty || save.busy,
    note: NOTE[save.status],
    save: save.save,
  };
}
