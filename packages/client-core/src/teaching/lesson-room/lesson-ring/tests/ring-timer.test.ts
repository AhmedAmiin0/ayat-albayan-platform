import type { RingCallee, RingState } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { msLeft, nextEdgeMs } from '../ring-timer';

const ID = '00000000-0000-4000-8000-000000000001';
const state = (now: string, callees: RingCallee[] = []): RingState => ({
  server_now: now,
  starts_at: '2026-12-20T10:00:00.000Z',
  ends_at: '2026-12-20T10:30:00.000Z',
  callees,
});
const ringing = (expires: string): RingCallee => ({
  student_id: ID,
  name: 'سارة',
  code: 'AB-1001',
  left: 1,
  last: { id: ID, status: 'ringing', expires_at: expires },
  refusal: 'already_ringing',
});

describe('msLeft', () => {
  it('counts down from server_now and never goes below 0', () => {
    const expires_at = '2026-12-20T10:10:30.000Z';
    expect(msLeft({ expires_at, server_now: '2026-12-20T10:10:10.000Z' })).toBe(20_000);
    expect(msLeft({ expires_at, server_now: '2026-12-20T10:11:00.000Z' })).toBe(0);
  });
});

describe('nextEdgeMs', () => {
  it('before the start: the start', () => {
    expect(nextEdgeMs(state('2026-12-20T09:59:00.000Z'))).toBe(60_000);
  });

  it('while a ring goes: its expiry, sooner than the end', () => {
    const s = state('2026-12-20T10:10:00.000Z', [ringing('2026-12-20T10:10:30.000Z')]);
    expect(nextEdgeMs(s)).toBe(30_000);
  });

  it('inside the window with no ring: the end', () => {
    expect(nextEdgeMs(state('2026-12-20T10:29:00.000Z'))).toBe(60_000);
  });

  it('after the end, or a ring already over: none ahead', () => {
    const s = state('2026-12-20T10:31:00.000Z', [ringing('2026-12-20T10:10:30.000Z')]);
    expect(nextEdgeMs(s)).toBeNull();
  });
});
