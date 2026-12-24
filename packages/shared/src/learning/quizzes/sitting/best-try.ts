import type { SentAnswer } from './attempt.schemas';
import type { TriedAttempt } from './sitting.types';

/** Of two attempts the one with the higher share, compared without a rounded percentage. */
const better = <T extends TriedAttempt>(best: T, next: T): T =>
  (next.points ?? 0) * best.out_of > (best.points ?? 0) * next.out_of ? next : best;

const counts = ({ state, points }: TriedAttempt): boolean => state !== 'void' && points !== null;

export function bestTry<T extends TriedAttempt>(attempts: readonly T[]): T | null {
  const [first, ...rest] = attempts.filter(counts);
  return first === undefined ? null : rest.reduce<T>(better, first);
}

const newer = (stored: SentAnswer | undefined, sent: SentAnswer): SentAnswer =>
  stored !== undefined && new Date(stored.made_at) >= new Date(sent.made_at) ? stored : sent;

/** One answer a question, the newest: sending twice or in another order changes nothing. */
export function joinAnswers(
  stored: readonly SentAnswer[],
  sent: readonly SentAnswer[],
): SentAnswer[] {
  const byNo = [...stored, ...sent].reduce(
    (known, one) => known.set(one.question_no, newer(known.get(one.question_no), one)),
    new Map<number, SentAnswer>(),
  );
  return [...byNo.values()].sort((a, b) => a.question_no - b.question_no);
}
