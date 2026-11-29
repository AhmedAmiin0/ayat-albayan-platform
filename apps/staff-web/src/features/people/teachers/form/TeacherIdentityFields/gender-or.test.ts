import { describe, expect, it } from 'vitest';
import { genderOr } from './gender-or';

describe('genderOr', () => {
  it('keeps a known gender', () => {
    expect(genderOr('female', 'male')).toBe('female');
  });

  it('falls back for an unknown value', () => {
    expect(genderOr('other', 'male')).toBe('male');
  });
});
