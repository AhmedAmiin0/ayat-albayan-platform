import type { ReportContent, SegmentKind } from './content';
import { withSegment } from './form';
import type { SurahRange } from '../report-routes/report-form.schemas';

/** Index -1 adds a new part; an existing part keeps its grade. */
export function placeRange(
  c: ReportContent,
  change: { kind: SegmentKind; index: number; range: SurahRange },
): ReportContent {
  const grade = change.index >= 0 ? (c.segments[change.index]?.grade ?? null) : null;
  return withSegment(c, {
    index: change.index,
    segment: { kind: change.kind, ...change.range, grade },
  });
}

/**
 * Several surahs at once: index -1 adds one part per range (up to MAX_SEGMENTS); an existing part
 * is moved to the first range only.
 */
export function placeRanges(
  c: ReportContent,
  change: { kind: SegmentKind; index: number; ranges: readonly SurahRange[] },
): ReportContent {
  const { kind, index, ranges } = change;
  const [first] = ranges;
  if (index >= 0) return first ? placeRange(c, { kind, index, range: first }) : c;
  return ranges.reduce((acc, range) => placeRange(acc, { kind, index: -1, range }), c);
}

/** One Quran track's free-text line; an empty text is stored as null on parse. */
export const withTrackNote = (
  c: ReportContent,
  change: { kind: SegmentKind; text: string },
): ReportContent => ({ ...c, notes: { ...c.notes, [change.kind]: change.text } });
