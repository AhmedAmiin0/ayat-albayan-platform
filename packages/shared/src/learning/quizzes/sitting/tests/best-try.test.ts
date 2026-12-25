import { describe, expect, it } from 'vitest';
import { acceptedTime, bestTry, joinAnswers, madeAt, type AttemptState } from '..';

const attempt = (no: number, points: number | null, over: object = {}) => ({
  no,
  points,
  out_of: 40,
  state: 'released' as AttemptState,
  ...over,
});

describe('bestTry', () => {
  it('is the one with the highest share, the first of two equal ones', () => {
    expect(bestTry([attempt(1, 20), attempt(2, 30)], 'family')?.no).toBe(2);
    expect(bestTry([attempt(1, 30), attempt(2, 30)], 'family')?.no).toBe(1);
  });

  it('compares shares, as a corrected quiz may be worth another whole', () => {
    const tries = [attempt(1, 30), attempt(2, 18, { out_of: 20 })];
    expect(bestTry(tries, 'family')?.no).toBe(2);
  });

  it('counts neither a void try nor one without a sum', () => {
    const tries = [attempt(1, 40, { state: 'void' }), attempt(2, null)];
    expect(bestTry([...tries, attempt(3, 0)], 'staff')?.no).toBe(3);
    expect(bestTry(tries, 'staff')).toBeNull();
  });

  it('shows a family released tries only, staff also what is marked but not told yet', () => {
    const states = ['open', 'handed_in', 'waiting', 'marked'] as const;
    const tries = states.map((state, i) => attempt(i + 1, 40 - i, { state }));
    expect(bestTry([...tries, attempt(5, 8)], 'family')?.no).toBe(5);
    expect(bestTry(tries, 'family')).toBeNull();
    expect(bestTry([...tries, attempt(5, 8)], 'staff')?.no).toBe(4);
  });
});

describe('joinAnswers', () => {
  const answer = (no: number, madeAt: string, typed: string) => ({
    question_no: no,
    made_at: madeAt,
    answer: { kind: 'text' as const, text: typed },
  });
  const at = (time: string): string => `2026-12-24T${time}.000Z`;
  const [EARLY, LATE] = [at('10:00:00'), at('10:01:00')];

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

  it('takes the later one of two answers sent together with the same time', () => {
    const [first, last] = [answer(1, EARLY, 'أ'), answer(1, EARLY, 'ب')];
    expect(joinAnswers([], [first, last])).toEqual([last]);
  });

  it('keeps her last choice from a clock 50 seconds ahead, however late the first is repeated', () => {
    const arrives = (made: string, now: string, typed: string) => {
      const sent = { made_at: at(made), now: at(now), ends_at: null, closed_by: null };
      return answer(1, acceptedTime(sent) ?? '', typed);
    };
    const changed = joinAnswers(
      [arrives('10:00:50', '10:00:00', 'أ')],
      [arrives('10:00:55', '10:00:05', 'ب')],
    );
    expect(joinAnswers(changed, [arrives('10:00:50', '10:00:12', 'أ')])).toEqual(changed);
    expect(changed).toMatchObject([{ answer: { text: 'ب' } }]);
  });

  it('keeps a change made by a right clock over the answer of one that ran ahead', () => {
    const ahead = answer(1, at('10:00:50'), 'أ');
    const change = answer(1, madeAt(at('10:00:20'), ahead), 'ب');
    expect(change.made_at).toBe('2026-12-24T10:00:50.001Z');
    expect(joinAnswers([ahead], [change])).toEqual([change]);
    expect(madeAt(at('10:02:00'), ahead)).toBe(at('10:02:00'));
    expect(madeAt(at('10:02:00'), undefined)).toBe(at('10:02:00'));
  });
});
