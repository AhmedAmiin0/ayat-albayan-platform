import { describe, expect, it } from 'vitest';
import { isRenewalChild } from './renewal-from';

describe('isRenewalChild', () => {
  it('a day to renew from: a renewal', () => {
    expect(isRenewalChild({ renewal_from: '2026-12-21' })).toBe(true);
  });

  it('no current package, an older API or no child picked: not a renewal', () => {
    expect(isRenewalChild({ renewal_from: null })).toBe(false);
    expect(isRenewalChild({})).toBe(false);
    expect(isRenewalChild(undefined)).toBe(false);
  });
});
