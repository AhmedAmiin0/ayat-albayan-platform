import { juzRanges } from '../quran/quran';
import type { SurahRange } from '../report-routes/report-form.schemas';
import {
  MAX_JUZ_PARTS,
  MAX_SEGMENTS,
  type ReportContent,
  type ReportJuzPart,
  type SegmentKind,
} from './content';

// Whole-juz parts of the v2 form, shared by web and mobile: a teacher ticks several juz of a
// track at once, then grades or removes each like a surah part.

/** The juz parts of one track, with their index in content.juzParts (for updates). */
export function juzPartsOf(
  content: ReportContent,
  kind: SegmentKind,
): { part: ReportJuzPart; index: number }[] {
  return content.juzParts.flatMap((part, index) => (part.kind === kind ? [{ part, index }] : []));
}

/** The juz parts a form can still add (MAX_JUZ_PARTS over all tracks). */
export const juzPartsLeft = (content: ReportContent): number =>
  Math.max(0, MAX_JUZ_PARTS - content.juzParts.length);

/** The surah parts a form can still add (MAX_SEGMENTS over all tracks). */
export const segmentsLeft = (content: ReportContent): number =>
  Math.max(0, MAX_SEGMENTS - content.segments.length);

const onTrack = (c: ReportContent, kind: SegmentKind, juz: number): boolean =>
  c.juzParts.some((p) => p.kind === kind && p.juz === juz);

/**
 * Adds the ticked juz to a track in pick order, ungraded: one the track already has is skipped,
 * and nothing is added past MAX_JUZ_PARTS (the form says how many are left before).
 */
export function addJuzParts(
  content: ReportContent,
  change: { kind: SegmentKind; juz: readonly number[] },
): ReportContent {
  const { kind } = change;
  return change.juz.reduce((c, juz) => {
    const fits = juzPartsLeft(c) > 0 && !onTrack(c, kind, juz);
    return fits ? { ...c, juzParts: [...c.juzParts, { kind, juz, grade: null }] } : c;
  }, content);
}

/** Replace (a new grade) or remove (part = null) one juz part. */
export function withJuzPart(
  content: ReportContent,
  change: { index: number; part: ReportJuzPart | null },
): ReportContent {
  const { index, part } = change;
  const juzParts = part
    ? content.juzParts.map((p, i) => (i === index ? part : p))
    : content.juzParts.filter((_, i) => i !== index);
  return { ...content, juzParts };
}

/** Every range the lesson covered: the surah parts, then each juz as its surah ranges. */
export function contentRanges(content: ReportContent): SurahRange[] {
  const surahs = content.segments.map(({ surah, from, to }) => ({ surah, from, to }));
  return [...surahs, ...content.juzParts.flatMap((p) => juzRanges(p.juz))];
}

/** The last juz part of a track as its last surah range (the picker's memory), else null. */
export function lastJuzRange(content: ReportContent, kind: SegmentKind): SurahRange | null {
  const last = juzPartsOf(content, kind).at(-1)?.part;
  return last ? (juzRanges(last.juz).at(-1) ?? null) : null;
}
