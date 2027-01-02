import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { placeErrorText } from '../student-place';
import { WORDS } from './words';

const AT = '2027-02-01T14:00:00.000Z';

describe('placeErrorText', () => {
  const texts = {
    ...{ words: WORDS, fallback: 'failed', when: (at: string) => `<${at}>` },
    ...{ lessonAt: AT, scope: 'remaining' as const },
  };
  const clash = { kind: 'student_busy', startsAt: AT, endsAt: AT };

  it('a clash names its time, without one the plain text', () => {
    const named = new ApiError(409, { code: 'student_clash', conflicts: [clash] });
    expect(placeErrorText(named, texts)).toBe(`busy at <${AT}>`);
    expect(placeErrorText(new ApiError(409, { code: 'student_clash' }), texts)).toBe('busy');
  });

  it('«this lesson only» is advised for a later clash of the second choice alone', () => {
    const later = { ...clash, startsAt: '2027-02-08T14:00:00.000Z' };
    const error = new ApiError(409, { code: 'student_clash', conflicts: [later] });
    const text = `busy at <${later.startsAt}>`;
    expect(placeErrorText(error, texts)).toBe(`${text}, this one only`);
    expect(placeErrorText(error, { ...texts, scope: 'one' })).toBe(text);
  });

  it('the last student: names the lesson to cancel first', () => {
    const named = new ApiError(409, { code: 'last_student', startsAt: AT });
    expect(placeErrorText(named, texts)).toBe(`alone at <${AT}>`);
  });

  it('a known code has its text, anything else the general one', () => {
    expect(placeErrorText(new ApiError(409, { code: 'last_student' }), texts)).toBe('last');
    expect(placeErrorText(new ApiError(500), texts)).toBe('failed');
    expect(placeErrorText(new Error('offline'), texts)).toBe('failed');
  });
});
