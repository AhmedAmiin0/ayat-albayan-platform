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
 * Several surahs at once, one part per range (up to MAX_SEGMENTS): index -1 adds them all; an
 * existing part moves to the first range (keeping its grade) and the others are added after.
 */
export function placeRanges(
  c: ReportContent,
  change: { kind: SegmentKind; index: number; ranges: readonly SurahRange[] },
): ReportContent {
  const { kind, index, ranges } = change;
  const [first, ...rest] = ranges;
  const moved = index >= 0 && first ? placeRange(c, { kind, index, range: first }) : c;
  const added = index >= 0 ? rest : ranges;
  return added.reduce((acc, range) => placeRange(acc, { kind, index: -1, range }), moved);
}

/** One Quran track's free-text line; an empty text is stored as null on parse. */
export const withTrackNote = (
  c: ReportContent,
  change: { kind: SegmentKind; text: string },
): ReportContent => ({ ...c, notes: { ...c.notes, [change.kind]: change.text } });
