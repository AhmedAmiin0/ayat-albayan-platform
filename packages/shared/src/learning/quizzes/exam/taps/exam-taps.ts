import type { ExamTap } from './exam-tap.schemas';
import type { UndoTap } from './exam-taps.types';

const live = (tap: ExamTap): boolean => tap.removed_at === null;

const sameMark = (a: ExamTap, b: ExamTap): boolean =>
  a.word !== null && a.word === b.word && a.kind === b.kind && a.place_no === b.place_no;

/** What counts. A word that two devices marked stands there twice, but it is one mistake. */
export const liveTaps = (taps: readonly ExamTap[]): ExamTap[] =>
  taps
    .filter(live)
    .filter((tap, i, all) => all.findIndex((one) => one === tap || sameMark(one, tap)) === i);

/** With every double of it: one left over would keep the word marked. */
const takeBack = (
  taps: readonly ExamTap[],
  gone: ExamTap | undefined,
  at: string,
): readonly ExamTap[] =>
  taps.map((tap) =>
    gone !== undefined && live(tap) && (tap === gone || sameMark(tap, gone))
      ? { ...tap, removed_at: at }
      : tap,
  );

/** A second tap on the same word takes the mark back; without a word each press is one more. */
export function tapWord(taps: readonly ExamTap[], tap: ExamTap): readonly ExamTap[] {
  const marked = taps.find((one) => live(one) && sameMark(one, tap));
  return marked === undefined ? [...taps, tap] : takeBack(taps, marked, tap.made_at);
}

/** The minus button beside the counts: it takes back the last of what they count. */
export const undoTap = (taps: readonly ExamTap[], undo: UndoTap): readonly ExamTap[] =>
  takeBack(
    taps,
    liveTaps(taps).findLast((tap) => tap.place_no === undo.place_no && tap.kind === undo.kind),
    undo.at,
  );

const removedMs = ({ removed_at: at }: ExamTap): number =>
  at === null ? Number.POSITIVE_INFINITY : new Date(at).getTime();

const sooner = (known: ExamTap | undefined, tap: ExamTap): ExamTap =>
  known !== undefined && removedMs(known) <= removedMs(tap) ? known : tap;

/** Two devices or a repeated sending: each id once, and what was taken back stays so. */
export const joinTaps = (mine: readonly ExamTap[], others: readonly ExamTap[]): ExamTap[] => [
  ...[...mine, ...others]
    .reduce(
      (joined, tap) => joined.set(tap.id, sooner(joined.get(tap.id), tap)),
      new Map<string, ExamTap>(),
    )
    .values(),
];
