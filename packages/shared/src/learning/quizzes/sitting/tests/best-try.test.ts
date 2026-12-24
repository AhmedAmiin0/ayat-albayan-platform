import { describe, expect, it } from 'vitest';
import { bestTry, joinAnswers, type AttemptState } from '..';

const attempt = (no: number, points: number | null, over: object = {}) => ({
  no,
  points,
  out_of: 40,
  state: 'released' as AttemptState,
  ...over,
});

describe('bestTry', () => {
  it('is the one with the highest share, the first of two equal ones', () => {
    expect(bestTry([attempt(1, 20), attempt(2, 30)])?.no).toBe(2);
    expect(bestTry([attempt(1, 30), attempt(2, 30)])?.no).toBe(1);
  });

  it('compares shares, as a corrected quiz may be worth another whole', () => {
    expect(bestTry([attempt(1, 30), attempt(2, 18, { out_of: 20 })])?.no).toBe(2);
  });

  it('counts neither a void try nor one without a sum', () => {
    const tries = [attempt(1, 40, { state: 'void' }), attempt(2, null, { state: 'open' })];
    expect(bestTry([...tries, attempt(3, 0)])?.no).toBe(3);
    expect(bestTry(tries)).toBeNull();
  });
});

describe('joinAnswers', () => {
  const answer = (no: number, madeAt: string, typed: string) => ({
    question_no: no,
    made_at: madeAt,
    answer: { kind: 'text' as const, text: typed },
  });
  const EARLY = '2026-12-24T10:00:00.000Z';
  const LATE = '2026-12-24T10:01:00.000Z';

  it('keeps the newer answer of each question, in whatever order they arrive', () => {
    const [old, fresh, second] = [
      answer(1, EARLY, 'أ'),
      answer(1, LATE, 'ب'),
      answer(2, EARLY, 'ج'),
    ];
    expect(joinAnswers([old], [fresh, second])).toEqual([fresh, second]);
    expect(joinAnswers([fresh], [second, old])).toEqual([fresh, second]);
  });

  it('puts the answers in the order of the questions', () => {
    const [third, first, second] = [3, 1, 2].map((no) => answer(no, EARLY, 'أ'));
    if (!third || !first || !second) throw new Error('three answers');
    expect(joinAnswers([third], [first, second])).toEqual([first, second, third]);
  });

  it('changes nothing when the same is sent twice', () => {
    const stored = [answer(1, EARLY, 'أ')];
    expect(joinAnswers(stored, [answer(1, EARLY, 'ب')])).toEqual(stored);
  });
});
