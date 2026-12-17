import { useMushafMarks, wordTextOf, type MarkedWord } from '@ab/client-core/mushaf';
import { surahName } from '@ab/shared';
import { wordParts, type MushafPage } from '@ab/shared/mushaf';
import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import type {
  MarksStudent,
  SaveMarksInput,
} from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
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

const signature = (input: Partial<SaveMarksInput> | undefined): string =>
  `${input?.studentId ?? ''}:${(input?.marks ?? []).map((m) => `${m.word}=${m.kind}`).join(',')}`;

/** «Saved» only while the list and the student are still what was saved. */
const noteOf = (status: keyof typeof NOTE, fresh: boolean): string =>
  status === 'success' && !fresh ? '' : NOTE[status];

type Students = readonly MarksStudent[];

/** The report the marks go to: the only student's, else the one the teacher picked. */
const chosen = (students: Students, picked: string | null): string | null =>
  students.length === 1 ? (students[0]?.id ?? null) : picked;

/** A group lesson asks whose report; with one student there is nothing to ask. */
const pickOf = (students: Students) =>
  students.length > 1 ? students.map((s) => ({ value: s.id, label: s.name })) : [];

const blocked = (input: { count: number; pending: boolean; studentId: string | null }): boolean =>
  input.count === 0 || input.pending || input.studentId === null;

/**
 * The lesson's marks in mushaf order and, for the lesson teacher, the save to one report: the
 * only student's, or in a group lesson the student the teacher picks (marks are not per student).
 */
export function useMarksList({ room, page }: MarksListProps) {
  const marks = useMushafMarks(room.mushaf);
  const { onSaveMarks, students } = room;
  const [picked, setPicked] = useState<string | null>(null);
  const studentId = chosen(students, picked);
  const save = useMutation({ mutationFn: async (input: SaveMarksInput) => onSaveMarks?.(input) });
  const fresh = signature(save.variables) === signature({ marks, studentId: studentId ?? '' });
  const saveFor = (id: string | null) =>
    id === null ? undefined : save.mutate({ marks, studentId: id });
  return {
    titleId: useId(),
    pickName: useId(),
    title: M.title.replace('{count}', mushafNumber(marks.length)),
    rows: marks.map((m) => rowOf(m, page)),
    canSave: onSaveMarks !== null && students.length > 0,
    pick: pickOf(students),
    studentId,
    setStudent: setPicked,
    saveDisabled: blocked({ count: marks.length, pending: save.isPending, studentId }),
    note: noteOf(save.status, fresh),
    save: () => saveFor(studentId),
  };
}
