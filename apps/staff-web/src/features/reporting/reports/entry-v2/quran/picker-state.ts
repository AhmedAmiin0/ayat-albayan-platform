import {
  ayahCount,
  segmentsLeft,
  segmentsOf,
  suggestRange,
  type MemoryView,
  type ReportContent,
  type SegmentKind,
  type SurahRange,
} from '@ab/shared';

/** What the picker edits: a part (index in content.segments) or a new one (-1) of a track. */
export interface PickTarget {
  kind: SegmentKind;
  index: number;
  /** Where it opens: the part's range, else right after the last saved one, else nothing picked. */
  start: SurahRange | null;
  /** The last saved ayah when it opened from the history, so the range starts after it. */
  after: number | null;
}

interface PickOptions {
  kind: SegmentKind;
  index: number;
  memory: MemoryView | null | undefined;
}

/**
 * The picker for a track's part: the part itself, or a new part right after today's last part of
 * the track, else after the student's last saved range (the history).
 */
export function pickTarget(content: ReportContent, opts: PickOptions): PickTarget {
  const { kind, index } = opts;
  const part = index >= 0 ? content.segments[index] : undefined;
  if (part) return { kind, index, start: rangeOf(part), after: null };
  const last = lastRange(content, opts);
  const start = suggestRange(last);
  return { kind, index: -1, start, after: start && last ? last.to : null };
}

const rangeOf = (r: SurahRange): SurahRange => ({ surah: r.surah, from: r.from, to: r.to });

/** Today's last part of the track, else the student's last saved range. */
function lastRange(content: ReportContent, { kind, memory }: PickOptions): SurahRange | null {
  const today = segmentsOf(content, kind).at(-1)?.segment;
  return today ? rangeOf(today) : (memory?.last[kind] ?? null);
}

/** A picked surah: the whole surah, unless already picked (its range stays, as on mobile). */
export function surahStart(current: SurahRange | null, surah: number): SurahRange {
  return current?.surah === surah ? current : { surah, from: 1, to: ayahCount(surah) };
}

/** Stepper or typed change, kept in the surah with from ≤ to (moving one end pushes the other). */
export function clampRange(range: SurahRange, change: { from?: number; to?: number }): SurahRange {
  const max = ayahCount(range.surah);
  const clamp = (n: number) => Math.min(max, Math.max(1, Math.round(n)));
  if (change.from !== undefined) {
    const from = clamp(change.from);
    return { ...range, from, to: Math.max(from, range.to) };
  }
  if (change.to !== undefined) {
    const to = clamp(change.to);
    return { ...range, from: Math.min(range.from, to), to };
  }
  return range;
}

/** Multi-select: a tapped surah joins the picked ones (tap order); a picked one leaves. */
export const toggleSurah = (picked: readonly number[], surah: number): number[] =>
  picked.includes(surah) ? picked.filter((n) => n !== surah) : [...picked, surah];

/** One picked surah keeps the (narrowed) range; several take their whole surahs. */
export function pickedRanges(picked: readonly number[], range: SurahRange | null): SurahRange[] {
  if (picked.length === 1 && range) return [range];
  return picked.map((surah) => ({ surah, from: 1, to: ayahCount(surah) }));
}

/** The range after a pick: one picked surah starts whole (or keeps its range), else none shows. */
export function rangeAfterPick(
  range: SurahRange | null,
  picked: readonly number[],
): SurahRange | null {
  const [only] = picked;
  if (picked.length === 1 && only !== undefined) return surahStart(range, only);
  return picked.length === 0 ? null : range;
}

/** The surah parts a pick may fill: the free ones, plus the edited part's own place. */
export const surahRoom = (content: ReportContent, index: number): number =>
  segmentsLeft(content) + Number(index >= 0);

/** How many fit when more are picked than there is room for (the rest are not added), else null. */
export const overCap = (picked: number, room: number): number | null =>
  picked > room ? room : null;
