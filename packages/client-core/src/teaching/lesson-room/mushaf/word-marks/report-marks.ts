import { mushafPageOf, type ReportContent, type ReportWordMark } from '@ab/shared';
import {
  compareWordKeys,
  wordParts,
  type LessonWordMark,
  type MushafPage,
  type WordMarkInput,
} from '@ab/shared/mushaf';
import type { AyahMarks, MarkRef } from './report-marks.types';

// docs/73: the report form pre-fills the lesson's marks with each word's text; the teacher may
// drop any before sending, which changes only this report. Pure.

const inMushafOrder = <M extends WordMarkInput>(marks: readonly M[]): M[] =>
  [...marks].sort((x, y) => compareWordKeys(x.word, y.word));

/** This student's stored marks, in mushaf order. */
export const marksOfStudent = (
  list: readonly LessonWordMark[],
  studentId: string,
): LessonWordMark[] => inMushafOrder(list.filter((m) => m.student_id === studentId));

const pageOfWord = (word: string): number => {
  const [surah, ayah] = wordParts(word);
  return mushafPageOf({ surah, ayah });
};

/** The pages the marks sit on, each once, in first-seen order. */
export const pagesOfMarks = (marks: readonly WordMarkInput[]): number[] => [
  ...new Set(marks.map((m) => pageOfWord(m.word))),
];

const textOn = (pages: readonly MushafPage[], word: string): string | undefined => {
  const [surah, ayah, n] = wordParts(word);
  const block = pages
    .flatMap((p) => p.b)
    .find((b) => b.t === 'ayah' && b.s === surah && b.a === ayah);
  return block?.t === 'ayah' ? block.w[n - 1] : undefined;
};

const markWithText = (m: WordMarkInput, text: string | undefined): ReportWordMark =>
  text === undefined ? { word: m.word, kind: m.kind } : { word: m.word, kind: m.kind, text };

/** Each mark with its word's text from the loaded pages; a word not found has no text. */
export const withText = (
  marks: readonly WordMarkInput[],
  pages: readonly MushafPage[],
): ReportWordMark[] => marks.map((m) => markWithText(m, textOn(pages, m.word)));

const ayahOf = (m: ReportWordMark): string => m.word.slice(0, m.word.lastIndexOf(':'));

/** The kept marks grouped by ayah, in mushaf order. */
export function byAyah(marks: readonly ReportWordMark[]): AyahMarks[] {
  const groups = new Map<string, ReportWordMark[]>();
  for (const m of inMushafOrder(marks)) {
    groups.set(ayahOf(m), [...(groups.get(ayahOf(m)) ?? []), m]);
  }
  return [...groups.entries()].map(([key, group]) => {
    const [surah, ayah] = wordParts(`${key}:1`);
    return { surah, ayah, marks: group };
  });
}

const same = (m: WordMarkInput, ref: MarkRef): boolean =>
  m.word === ref.word && m.kind === ref.kind;

/** What the report sends without this one mark. */
export const withoutMark = (marks: readonly ReportWordMark[], ref: MarkRef): ReportWordMark[] =>
  marks.filter((m) => !same(m, ref));

const prefills = (content: ReportContent, stored: readonly ReportWordMark[] | undefined): boolean =>
  content.wordMarks === undefined && (stored?.length ?? 0) > 0;

/** An untouched form takes the stored marks; once the teacher kept or removed any, hers stand. */
export const withKeptMarks = (
  content: ReportContent,
  stored: readonly ReportWordMark[] | undefined,
): ReportContent =>
  prefills(content, stored) ? { ...content, wordMarks: [...(stored ?? [])] } : content;
