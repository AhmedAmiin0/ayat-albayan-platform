import { JUZ_NAMES, SEGMENT_KINDS, type ReportContent } from '@ab/shared';
import type { Grade } from '@ab/catalog';
import { fillSlots, rangeLabel } from '../v2-text';
import type { ReportLine, ReportV2Text } from './v2-lines';

export const gradeOf = (g: Grade | null, text: ReportV2Text): string | null =>
  g ? text.grade[g] : null;

const withGrade = (value: string, grade: string | null) => (grade ? `${value} · ${grade}` : value);

/** A Quran lesson's lines: surah parts, then whole-juz parts, each track's note, tajweed. */
export function quranLines(c: ReportContent, text: ReportV2Text): ReportLine[] {
  const { v2 } = text;
  const parts = c.segments.map((s, i) => ({
    key: `segment.${i}`,
    label: v2.segment[s.kind],
    value: withGrade(rangeLabel(s, { words: v2, lang: text.lang }), gradeOf(s.grade, text)),
  }));
  const juz = c.juzParts.map((p, i) => ({
    key: `juz.${i}`,
    label: v2.segment[p.kind],
    value: withGrade(
      fillSlots(v2.juzValue, { juz: p.juz, name: JUZ_NAMES[p.juz - 1] ?? '' }),
      gradeOf(p.grade, text),
    ),
  }));
  const notes = SEGMENT_KINDS.map((k) => ({
    key: `note.${k}`,
    label: fillSlots(v2.trackNote, { track: v2.segment[k] }),
    value: c.notes[k],
  }));
  const topic = c.tajweed ? v2.tajweed[c.tajweed] : null;
  const tajweed = { key: 'tajweed', label: v2.tajweedTitle, value: topic };
  return [...parts, ...juz, ...notes, tajweed];
}
