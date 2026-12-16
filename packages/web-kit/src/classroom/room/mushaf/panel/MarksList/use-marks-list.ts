import { useMushafMarks, wordTextOf, type MarkedWord } from '@ab/client-core';
import { surahName, wordParts, type MushafPage } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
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

const signature = (marks: readonly MarkedWord[] | undefined): string =>
  (marks ?? []).map((m) => `${m.word}=${m.kind}`).join(',');

/** «Saved» only while the list is still what was saved; a newer mark needs another save. */
const noteOf = (status: keyof typeof NOTE, fresh: boolean): string =>
  status === 'success' && !fresh ? '' : NOTE[status];

/** The lesson's marks in mushaf order and, for the lesson teacher, the save to the report. */
export function useMarksList({ room, page }: MarksListProps) {
  const marks = useMushafMarks(room.mushaf);
  const { onSaveMarks } = room;
  const save = useMutation({ mutationFn: async (all: MarkedWord[]) => onSaveMarks?.(all) });
  return {
    titleId: useId(),
    title: M.title.replace('{count}', mushafNumber(marks.length)),
    rows: marks.map((m) => rowOf(m, page)),
    canSave: onSaveMarks !== null,
    saveDisabled: marks.length === 0 || save.isPending,
    note: noteOf(save.status, signature(save.variables) === signature(marks)),
    save: () => save.mutate(marks),
  };
}
