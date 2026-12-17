import {
  wordTextOf,
  type MarkedWord,
  type MarksStudent,
  type SaveMarks,
  type SaveMarksInput,
} from '@ab/client-core/mushaf';
import { surahName } from '@ab/shared';
import { wordParts, type MushafPage } from '@ab/shared/mushaf';
import { z } from 'zod';
import { t } from '../../../../lib/i18n/i18n';
import { locale } from '../../../../lib/i18n/locale';
import { mushafNumber } from '../../look';
import type { MarkRow } from './MarksList.types';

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
type SaveStatus = z.infer<typeof saveStatus>;

const SAVE_NOTE = z.record(saveStatus, z.string()).readonly().decode({
  idle: '',
  pending: M.saving,
  success: M.saved,
  error: M.failed,
});

/** What a save covered: the student and every word with its kind, in mushaf order. */
const savedAs = (input: SaveMarksInput): string =>
  [input.studentId, ...input.marks.map((m) => `${m.word}=${m.kind}`)].join('|');

const isSaved = (last: SaveMarksInput | undefined, now: SaveMarksInput): boolean =>
  last !== undefined && savedAs(last) === savedAs(now);

/** «Saved» only while the list and the student are still what was saved. */
export const noteOf = (status: SaveStatus, input: { last?: SaveMarksInput; now: SaveMarksInput }) =>
  status === 'success' && !isSaved(input.last, input.now) ? '' : SAVE_NOTE[status];

export const canSave = (save: SaveMarks | null, students: readonly MarksStudent[]): boolean =>
  save !== null && students.length > 0;

export const nothingToSave = (marks: readonly MarkedWord[], studentId: string | null): boolean =>
  marks.length === 0 || studentId === null;

/** With one student there is nothing to ask; a group lesson asks whose report. */
export const reportOf = (students: readonly MarksStudent[], picked: string | null) =>
  students.length === 1 ? (students.at(0)?.id ?? null) : picked;

export const pickable = (students: readonly MarksStudent[]) =>
  students.length < 2 ? [] : students.map((s) => ({ value: s.id, label: s.name }));
