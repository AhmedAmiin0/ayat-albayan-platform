import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { isGenderRefusal } from '../gender-refusal';

describe('isGenderRefusal', () => {
  it('knows the refusal of a man for a girl, and nothing else', () => {
    expect(isGenderRefusal(new ApiError(409, { code: 'gender_rule' }))).toBe(true);
    expect(isGenderRefusal(new ApiError(409, { code: 'duplicate' }))).toBe(false);
    expect(isGenderRefusal(new ApiError(500))).toBe(false);
    expect(isGenderRefusal(new Error('network'))).toBe(false);
  });
});
