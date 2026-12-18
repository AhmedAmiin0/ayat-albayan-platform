import { describe, expect, it } from 'vitest';
import { DRAIN_MAX_MS, drainMs } from '@/config/role/drain/drain-ms';

describe('drainMs: SHUTDOWN_DRAIN_MS and the role defaults', () => {
  it('drains 8 s by default only behind the load balancer (api)', () => {
    expect(drainMs('api', {})).toBe(8_000);
    expect(drainMs('worker', {})).toBe(0);
    expect(drainMs('all', {})).toBe(0);
  });

  it('treats a blank value as unset', () => {
    expect(drainMs('api', { SHUTDOWN_DRAIN_MS: '  ' })).toBe(8_000);
    expect(drainMs('all', { SHUTDOWN_DRAIN_MS: '' })).toBe(0);
  });

  it('takes a set value in every role, 0 included', () => {
    expect(drainMs('api', { SHUTDOWN_DRAIN_MS: '0' })).toBe(0);
    expect(drainMs('worker', { SHUTDOWN_DRAIN_MS: '3000' })).toBe(3_000);
    expect(drainMs('all', { SHUTDOWN_DRAIN_MS: String(DRAIN_MAX_MS) })).toBe(DRAIN_MAX_MS);
  });

  it('keeps the drain and the close inside the 30 s stop grace', () => {
    expect(DRAIN_MAX_MS).toBe(9_000);
  });

  it.each(['-1', '1.5', 'soon', String(DRAIN_MAX_MS + 1)])('stops the boot on %s', (raw) => {
    expect(() => drainMs('api', { SHUTDOWN_DRAIN_MS: raw })).toThrow();
  });
});
