import { describe, expect, it } from 'vitest';
import { answersShown, outcomeOf } from '..';
import { DEFAULT_STEPS } from '../../schemes';

const rules = { steps: DEFAULT_STEPS, pass_pct: 80 };
const sum = { points: 312, out_of: 400 };

describe('outcomeOf', () => {
  it('releases a quiz by itself, an exam only by the teacher', () => {
    expect(
      outcomeOf({ kind: 'quiz', sum, waiting: 0, rules: { ...rules, pass_pct: null } }),
    ).toEqual({
      state: 'released',
      grade: 'good',
      passed: null,
    });
    expect(outcomeOf({ kind: 'exam', sum, waiting: 0, rules })).toEqual({
      state: 'marked',
      grade: 'good',
      passed: false,
    });
  });

  it('passes at the edge', () => {
    const edge = { points: 320, out_of: 400 };
    expect(outcomeOf({ kind: 'exam', sum: edge, waiting: 0, rules })).toMatchObject({
      grade: 'very_good',
      passed: true,
    });
  });

  it('says nothing while an answer waits for a person', () => {
    const waiting = { state: 'waiting', grade: null, passed: null };
    expect(outcomeOf({ kind: 'quiz', sum, waiting: 1, rules })).toEqual(waiting);
    expect(outcomeOf({ kind: 'exam', sum, waiting: 2, rules })).toEqual(waiting);
  });
});

describe('answersShown', () => {
  const facts = {
    ...{ released: true, all_right: false },
    ...{ may_try_again: false, sitting_now: false },
    ...{ others_may_sit: false, others_sitting_now: false },
  };

  it('quiz: after her last try, or when all is right', () => {
    expect(answersShown('quiz', facts)).toBe(true);
    expect(answersShown('quiz', { ...facts, may_try_again: true })).toBe(false);
    expect(answersShown('quiz', { ...facts, may_try_again: true, all_right: true })).toBe(true);
    expect(answersShown('quiz', { ...facts, others_may_sit: true })).toBe(true);
  });

  it('written exam: when nobody of that giving may still sit it', () => {
    expect(answersShown('written', facts)).toBe(true);
    expect(answersShown('written', { ...facts, others_may_sit: true })).toBe(false);
    expect(answersShown('written', { ...facts, may_try_again: true })).toBe(false);
    expect(answersShown('written', { ...facts, others_may_sit: true, all_right: true })).toBe(
      false,
    );
  });

  it('not while she sits her last try, which no longer counts as one she may start', () => {
    expect(answersShown('quiz', { ...facts, sitting_now: true })).toBe(false);
    expect(answersShown('quiz', { ...facts, sitting_now: true, all_right: true })).toBe(false);
    expect(answersShown('written', { ...facts, sitting_now: true })).toBe(false);
  });

  it('written exam: not while somebody else of that giving is in the middle of it', () => {
    expect(answersShown('written', { ...facts, others_sitting_now: true })).toBe(false);
    expect(answersShown('quiz', { ...facts, others_sitting_now: true })).toBe(true);
  });

  it('oral exam: the marked words come with the result', () => {
    expect(answersShown('oral', { ...facts, others_sitting_now: true, may_try_again: true })).toBe(
      true,
    );
  });

  it('never before the result is out', () => {
    for (const kind of ['quiz', 'written', 'oral'] as const) {
      expect(answersShown(kind, { ...facts, released: false, all_right: true })).toBe(false);
    }
  });
});
