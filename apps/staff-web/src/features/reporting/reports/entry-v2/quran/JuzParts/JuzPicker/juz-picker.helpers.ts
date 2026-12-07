import { JUZ_NAMES, juzPartsOf, type ReportContent, type SegmentKind } from '@ab/shared';
import type { JuzChoice } from './JuzPicker.types';

/** The 30 juz in order, each with its name, whether the track has it and whether it is ticked. */
export function juzChoices(
  content: ReportContent,
  opts: { kind: SegmentKind; picked: readonly number[] },
): JuzChoice[] {
  const taken = new Set(juzPartsOf(content, opts.kind).map(({ part }) => part.juz));
  return JUZ_NAMES.map((name, i) => ({
    juz: i + 1,
    name,
    onTrack: taken.has(i + 1),
    on: opts.picked.includes(i + 1),
  }));
}

/** A tapped juz joins the ticked ones (tap order); a ticked one leaves. */
export const toggleJuz = (picked: readonly number[], juz: number): number[] =>
  picked.includes(juz) ? picked.filter((n) => n !== juz) : [...picked, juz];
