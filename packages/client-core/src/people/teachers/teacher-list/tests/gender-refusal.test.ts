import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { genderRefusalWord, isGenderRefusal, isManInFile } from '../gender-refusal';

describe('isGenderRefusal', () => {
  it('knows the refusal of a man for a girl, and nothing else', () => {
    expect(isGenderRefusal(new ApiError(409, { code: 'gender_rule' }))).toBe(true);
    expect(isGenderRefusal(new ApiError(409, { code: 'duplicate' }))).toBe(false);
    expect(isGenderRefusal(new ApiError(500))).toBe(false);
    expect(isGenderRefusal(new Error('network'))).toBe(false);
  });
});

describe('isManInFile', () => {
  it('only when the API says so', () => {
    const refused = (over: object) => new ApiError(409, { code: 'gender_rule', ...over });
    expect(isManInFile(refused({ man_in: 'file' }))).toBe(true);
    expect([refused({ man_in: 'lessons' }), refused({}), new Error('x')].some(isManInFile)).toBe(
      false,
    );
  });
});

describe('genderRefusalWord: what to do before the gender can change', () => {
  const refused = (over: object = {}) => new ApiError(409, { code: 'gender_rule', ...over });

  it('a man in her file, or a refusal from an older API: choose a woman first', () => {
    expect(genderRefusalWord(refused({ man_in: 'file' }))).toBe('genderRefused');
    expect(genderRefusalWord(refused())).toBe('genderRefused');
    expect(genderRefusalWord(new Error('network'))).toBe('genderRefused');
  });

  it('a woman is chosen already and a man stands in lessons ahead: move those', () => {
    expect(genderRefusalWord(refused({ man_in: 'lessons' }))).toBe('genderRefusedLessons');
  });
});
