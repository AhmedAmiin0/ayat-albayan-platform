import { afterEach, describe, expect, it, vi } from 'vitest';
import { learnServerTime } from '../../core/clock';
import { provisionalMessage } from './provisional';

const DEVICE = Date.parse('2026-10-03T10:00:00.000Z');
const row = { id: 'tmp-1', phone: '+966500000001', body: 'السلام عليكم' };

afterEach(() => {
  learnServerTime(new Date(DEVICE).toUTCString(), DEVICE);
  vi.useRealTimers();
});

describe('provisionalMessage (R16: an optimistic row sorts by server time)', () => {
  it('stamps the server time when no time is given', () => {
    vi.useFakeTimers({ now: DEVICE });
    learnServerTime('Sat, 03 Oct 2026 12:00:00 GMT', DEVICE);
    expect(provisionalMessage(row).created_at).toBe('2026-10-03T12:00:00.000Z');
  });

  it('keeps a given time', () => {
    const now = new Date('2026-10-03T08:00:00.000Z');
    expect(provisionalMessage({ ...row, now }).created_at).toBe('2026-10-03T08:00:00.000Z');
  });
});
