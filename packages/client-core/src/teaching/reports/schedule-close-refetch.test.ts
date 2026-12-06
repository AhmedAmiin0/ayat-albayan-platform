import { afterEach, describe, expect, it, vi } from 'vitest';
import { learnServerTime } from '../../core/clock';
import { AFTER_CLOSE_MS, scheduleCloseRefetch } from './server-window';

const DEVICE = Date.parse('2026-11-11T10:20:00.000Z');
const report = { can_edit: true, edit_until: '2026-11-11T12:20:30.000Z' };

const plan = () => ({ round: 0, refetch: vi.fn(() => Promise.resolve()), next: vi.fn() });

afterEach(() => {
  learnServerTime(new Date(DEVICE).toUTCString(), DEVICE);
  vi.useRealTimers();
});

describe('scheduleCloseRefetch (R16: the close is timed by the server clock)', () => {
  it('a device two hours behind the API refetches 30 s after the server close', () => {
    vi.useFakeTimers({ now: DEVICE });
    learnServerTime('Wed, 11 Nov 2026 12:20:00 GMT', DEVICE);
    const p = plan();
    scheduleCloseRefetch(report, p);
    vi.advanceTimersByTime(30_000 + AFTER_CLOSE_MS - 1);
    expect(p.refetch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(p.refetch).toHaveBeenCalledOnce();
  });

  it('the cleanup cancels the refetch', () => {
    vi.useFakeTimers({ now: DEVICE });
    learnServerTime('Wed, 11 Nov 2026 12:20:00 GMT', DEVICE);
    const p = plan();
    scheduleCloseRefetch(report, p)();
    vi.advanceTimersByTime(60_000);
    expect(p.refetch).not.toHaveBeenCalled();
  });
});
