import type { ExamTap } from './exam-tap.schemas';
import type { UndoTap } from './exam-taps.types';

const live = (tap: ExamTap): boolean => tap.removed_at === null;

export const liveTaps = (taps: readonly ExamTap[]): ExamTap[] => taps.filter(live);

const sameMark = (a: ExamTap, b: ExamTap): boolean =>
  a.word !== null && a.word === b.word && a.kind === b.kind && a.place_no === b.place_no;

const takeBack = (
  taps: readonly ExamTap[],
  gone: ExamTap | undefined,
  at: string,
): readonly ExamTap[] => taps.map((tap) => (tap === gone ? { ...tap, removed_at: at } : tap));

/** A second tap on the same word takes the mark back; without a word each press is one more. */
export function tapWord(taps: readonly ExamTap[], tap: ExamTap): readonly ExamTap[] {
  const marked = taps.find((one) => live(one) && sameMark(one, tap));
  return marked === undefined ? [...taps, tap] : takeBack(taps, marked, tap.made_at);
}

/** The minus button beside the counts. */
export const undoTap = (taps: readonly ExamTap[], undo: UndoTap): readonly ExamTap[] =>
  takeBack(
    taps,
    taps.findLast((tap) => live(tap) && tap.place_no === undo.place_no && tap.kind === undo.kind),
    undo.at,
  );

const joined = (tap: ExamTap, other: ExamTap | undefined): ExamTap => ({
  ...tap,
  removed_at: tap.removed_at ?? other?.removed_at ?? null,
});

/** Two devices or a repeated sending: each id once, and what was taken back stays so. */
export function joinTaps(mine: readonly ExamTap[], others: readonly ExamTap[]): ExamTap[] {
  const known = new Set(mine.map(({ id }) => id));
  const theirs = new Map(others.map((tap) => [tap.id, tap]));
  return [
    ...mine.map((tap) => joined(tap, theirs.get(tap.id))),
    ...others.filter(({ id }) => !known.has(id)),
  ];
}
