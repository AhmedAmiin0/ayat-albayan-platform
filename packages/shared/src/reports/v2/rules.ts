import { GRADES, type Attendance, type Grade, type Program } from '@ab/catalog';
import { ayahCount, nextAyah } from '../quran/quran';
import { attended } from '../rules';
import {
  ARABIC_SKILLS,
  emptyContent,
  ISLAMIC_RATES,
  SEGMENT_KINDS,
  type ReportContent,
  type SegmentKind,
} from './content';
import type { MemoryView, SurahRange } from '../report-routes/report-form.schemas';
import { lastJuzRange } from './juz-parts';

const RECENT = 4;

/** A track's last range: its last surah part, else its last juz part's last surah range. */
function lastRange(content: ReportContent, kind: SegmentKind): SurahRange | null {
  const seg = content.segments.filter((s) => s.kind === kind).at(-1);
  return seg ? { surah: seg.surah, from: seg.from, to: seg.to } : lastJuzRange(content, kind);
}

/** History (submitted v2 contents, newest first) → MemoryView. Old (v1) reports are never read. */
export function memoryOf(contents: readonly ReportContent[]): MemoryView {
  const last = Object.fromEntries(
    SEGMENT_KINDS.map((k) => [k, lastRangeOf(contents, k)]),
  ) as MemoryView['last'];
  return { last, recent_surahs: recentSurahs(contents) };
}

/** The last range of this track in the newest report that has one. */
function lastRangeOf(contents: readonly ReportContent[], kind: SegmentKind): SurahRange | null {
  for (const content of contents) {
    const range = lastRange(content, kind);
    if (range) return range;
  }
  return null;
}

const recentSurahs = (contents: readonly ReportContent[]): number[] =>
  [...new Set(contents.flatMap((c) => c.segments.map((s) => s.surah)))].slice(0, RECENT);

/**
 * Where the picker opens for a track: right after the last saved ayah, as long as the last range
 * (capped at the surah's end). No history: null (the teacher picks the surah).
 */
export function suggestRange(last: SurahRange | null): SurahRange | null {
  if (!last) return null;
  const start = nextAyah({ surah: last.surah, ayah: last.to });
  if (!start) return null;
  const length = last.to - last.from + 1;
  return {
    surah: start.surah,
    from: start.ayah,
    to: Math.min(ayahCount(start.surah), start.ayah + length - 1),
  };
}

/** The grades a program's content carries, in form order. */
export function contentGrades(program: Program, content: ReportContent): (Grade | null)[] {
  if (program === 'quran')
    return [...content.segments.map((s) => s.grade), ...content.juzParts.map((p) => p.grade)];
  if (program === 'arabic') return ARABIC_SKILLS.map((k) => content.arabic?.skills[k] ?? null);
  return ISLAMIC_RATES.map((k) => content.islamic?.rates[k] ?? null);
}

/** The rounded mean of the graded rows (excellent = 0 ... needs revision = 4). */
export function suggestOverall(program: Program, content: ReportContent): Grade | null {
  const idx = contentGrades(program, content)
    .filter((g): g is Grade => g !== null)
    .map((g) => GRADES.indexOf(g));
  if (idx.length === 0) return null;
  return GRADES[Math.round(idx.reduce((a, b) => a + b, 0) / idx.length)] ?? null;
}

/**
 * What a send stores: attended → only the taught program's part (the others are hidden on the
 * form); absent or excused → no content at all (the form hides every content section).
 */
export function keptContent(
  attendance: Attendance,
  program: Program,
  content: ReportContent,
): ReportContent {
  const empty = emptyContent();
  if (!attended(attendance)) return empty;
  if (program === 'quran')
    return {
      ...empty,
      segments: content.segments,
      juzParts: content.juzParts,
      tajweed: content.tajweed,
      quick: content.quick,
      notes: content.notes,
    };
  if (program === 'arabic') return { ...empty, arabic: content.arabic, quick: content.quick };
  return { ...empty, islamic: content.islamic, quick: content.quick };
}

const firstOf = (content: ReportContent, kind: SegmentKind): Grade | null =>
  content.segments.find((s) => s.kind === kind)?.grade ??
  content.juzParts.find((p) => p.kind === kind)?.grade ??
  null;

/**
 * The v1 grade columns a v2 report still fills, so the history chart and lists read it: each
 * track's first surah part (else its first juz part) → recitation / memorization / revision.
 * The other rubrics stay null.
 */
export function legacyGrades(
  content: ReportContent,
): Record<'grade_recitation' | 'grade_memorization' | 'grade_revision', Grade | null> {
  return {
    grade_recitation: firstOf(content, 'recited'),
    grade_memorization: firstOf(content, 'new'),
    grade_revision: firstOf(content, 'revision'),
  };
}
