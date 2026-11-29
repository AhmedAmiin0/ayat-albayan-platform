import { describe, expect, it } from 'vitest';
import { healthOf } from './numbers.mapper';

const EMPTY = {
  ok: false,
  status: null,
  quality_rating: null,
  verified_name: null,
  gaps: [],
  errors: 0,
};

describe('healthOf', () => {
  it('reads null, a scalar and an array as no health', () => {
    expect(healthOf(null)).toBeNull();
    expect(healthOf(3)).toBeNull();
    expect(healthOf(['ok'])).toBeNull();
  });

  it('reads every unknown field as its empty value', () => {
    expect(healthOf({})).toEqual(EMPTY);
    const bad = { ok: 'yes', status: 1, quality_rating: {}, verified_name: [], gaps: 'x', errors: '2' };
    expect(healthOf(bad)).toEqual(EMPTY);
  });

  it('keeps the known fields and only the text gaps', () => {
    const raw = {
      ok: true,
      status: 'CONNECTED',
      quality_rating: 'GREEN',
      verified_name: null,
      gaps: ['WA_WABA_ID', 2, null, 'WA_APP_ID'],
      errors: 1,
      extra: 'dropped',
    };
    expect(healthOf(raw)).toEqual({
      ok: true,
      status: 'CONNECTED',
      quality_rating: 'GREEN',
      verified_name: null,
      gaps: ['WA_WABA_ID', 'WA_APP_ID'],
      errors: 1,
    });
  });
});
