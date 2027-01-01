import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { placeErrorText, placeMoney, placeTold } from '..';
import { WORDS } from './words';

const left = (lessons_left: number) => ({ lessons_left, lessons_total: 8 });
const AT = '2027-02-01T14:00:00.000Z';

describe('placeMoney: what the package of the added student says', () => {
  it('enough lessons left is a plain line', () => {
    expect(placeMoney(WORDS, left(5), 5)).toEqual({ text: 'left 5 of 8', warns: false });
  });

  it('fewer than the lessons picked, or none, warns', () => {
    expect(placeMoney(WORDS, left(4), 5)).toEqual({ text: 'short 4 of 8', warns: true });
    expect(placeMoney(WORDS, left(0), 1)).toEqual({ text: 'short 0 of 8', warns: true });
    expect(placeMoney(WORDS, left(-2), 1)).toEqual({ text: 'short 0 of 8', warns: true });
  });

  it('no running package warns', () => {
    expect(placeMoney(WORDS, null, 1)).toEqual({ text: 'none', warns: true });
  });
});

describe('placeTold: whether the family hears of it', () => {
  it('an added family is told while the confirmation is on; nobody when one leaves', () => {
    expect(placeTold(WORDS, { action: 'add', isTold: true })).toBe('told');
    expect(placeTold(WORDS, { action: 'add', isTold: false })).toBe('not told');
    expect(placeTold(WORDS, { action: 'remove', isTold: false })).toBe('tell them');
  });
});

describe('placeErrorText', () => {
  const texts = { words: WORDS, fallback: 'failed', when: (at: string) => `<${at}>` };
  const clash = { kind: 'student_busy', startsAt: AT, endsAt: AT };

  it('a clash names its time, without one the plain text', () => {
    const named = new ApiError(409, { code: 'student_clash', conflicts: [clash] });
    expect(placeErrorText(named, texts)).toBe(`busy at <${AT}>`);
    expect(placeErrorText(new ApiError(409, { code: 'student_clash' }), texts)).toBe('busy');
  });

  it('a known code has its text, anything else the general one', () => {
    expect(placeErrorText(new ApiError(409, { code: 'last_student' }), texts)).toBe('last');
    expect(placeErrorText(new ApiError(500), texts)).toBe('failed');
    expect(placeErrorText(new Error('offline'), texts)).toBe('failed');
  });
});
