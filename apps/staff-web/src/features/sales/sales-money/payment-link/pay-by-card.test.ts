import { describe, expect, it } from 'vitest';
import { payByCardOffered } from './pay-by-card';

describe('payByCardOffered', () => {
  it('an unpaid package with nothing paid', () => {
    expect(payByCardOffered({ status: 'unpaid', paid: 0 })).toBe(true);
  });

  it.each(['active', 'cancelled', 'expired', 'paused'])('not for a %s package', (status) => {
    expect(payByCardOffered({ status, paid: 0 })).toBe(false);
  });

  it('not once a part is paid', () => {
    expect(payByCardOffered({ status: 'unpaid', paid: 10 })).toBe(false);
  });
});
