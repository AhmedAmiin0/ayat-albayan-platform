import { describe, expect, it } from 'vitest';
import { gateWaiting } from './staff-link';

describe('gateWaiting', () => {
  it('waits while the sign-in is unknown', () => {
    expect(gateWaiting({ mePending: true, staff: false, lookupFailed: true })).toBe(true);
  });

  it('waits for a staff room unless its lookup failed', () => {
    expect(gateWaiting({ mePending: false, staff: true, lookupFailed: false })).toBe(true);
    expect(gateWaiting({ mePending: false, staff: true, lookupFailed: true })).toBe(false);
  });

  it('lets a guest through at once', () => {
    expect(gateWaiting({ mePending: false, staff: false, lookupFailed: false })).toBe(false);
  });
});
