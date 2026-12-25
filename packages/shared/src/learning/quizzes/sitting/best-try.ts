import { z } from 'zod';
import { attemptState, resultReader, type ResultReader, type SentAnswer } from './attempt.schemas';
import type { TriedAttempt } from './sitting.types';

/** Of two attempts the one with the higher share, compared without a rounded percentage. */
const better = <T extends TriedAttempt>(best: T, next: T): T =>
  (next.points ?? 0) * best.out_of > (best.points ?? 0) * next.out_of ? next : best;

const COUNTED = z
  .record(resultReader, z.array(attemptState))
  .readonly()
  .decode({ family: ['released'], staff: ['marked', 'released'] });

export function bestTry<T extends TriedAttempt>(
  attempts: readonly T[],
  reader: ResultReader,
): T | null {
  const [first, ...rest] = attempts.filter(
    ({ state, points }) => points !== null && COUNTED[reader].includes(state),
  );
  return first === undefined ? null : rest.reduce<T>(better, first);
}

/**
 * The time a device gives an answer it makes at `now`: always later than the one it replaces, which
 * may stand a little in the future when the clock that made it ran ahead.
 */
export const madeAt = (now: string, replaced: SentAnswer | undefined): string =>
  replaced === undefined || new Date(now) > new Date(replaced.made_at)
    ? now
    : new Date(new Date(replaced.made_at).getTime() + 1).toISOString();

const newer = (known: SentAnswer | undefined, next: SentAnswer): SentAnswer =>
  known !== undefined && new Date(known.made_at) > new Date(next.made_at) ? known : next;

/**
 * One answer a question, the newest: sending twice or in another order changes nothing. Of two with
 * the same time the later in the list wins, so what is stored stands last.
 */
export function joinAnswers(
  stored: readonly SentAnswer[],
  sent: readonly SentAnswer[],
): SentAnswer[] {
  const byNo = [...sent, ...stored].reduce(
    (known, one) => known.set(one.question_no, newer(known.get(one.question_no), one)),
    new Map<number, SentAnswer>(),
  );
  return [...byNo.values()].sort((a, b) => a.question_no - b.question_no);
}
