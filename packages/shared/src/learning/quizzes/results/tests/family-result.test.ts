import { describe, expect, it } from 'vitest';
import { familyResult } from '..';

const result = { points: 312, out_of: 400, grade: 'good', passed: false } as const;
const hidden = { points: null, out_of: null, grade: null, passed: null };

describe('familyResult', () => {
  it('shows the word, the number or both, as the academy chose', () => {
    const view = { fail_word_shown: false };
    expect(familyResult(result, { ...view, show: 'word' })).toEqual({ ...hidden, grade: 'good' });
    expect(familyResult(result, { ...view, show: 'number' })).toEqual({
      ...hidden,
      points: 312,
      out_of: 400,
    });
    expect(familyResult(result, { ...view, show: 'both' })).toEqual({ ...result, passed: null });
  });

  it('tells passed or not only where the scheme allows it, passed too', () => {
    const allowed = { show: 'word', fail_word_shown: true } as const;
    expect(familyResult(result, allowed).passed).toBe(false);
    expect(familyResult({ ...result, passed: true }, allowed).passed).toBe(true);
    const silent = { ...allowed, fail_word_shown: false };
    expect(familyResult({ ...result, passed: true }, silent).passed).toBeNull();
  });
});
