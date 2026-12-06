import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { queuedLine, stamp } from '@/inbox/messages/hooks/message-text';

// The device reads 2026-10-01 23:00 in Riyadh; the server is already at 2026-10-02 11:00.
const DEVICE = Date.parse('2026-10-01T20:00:00Z');
const SERVER = 'Fri, 02 Oct 2026 08:00:00 GMT';
const ZONE = { tz: 'Asia/Riyadh', cycle: '24' } as const;

beforeEach(() => {
  jest.useFakeTimers({ now: DEVICE });
  learnServerTime(SERVER, DEVICE);
});
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  jest.useRealTimers();
});

test('a stamp with no «now» counts today on the server clock', () => {
  expect(stamp('2026-10-02T07:30:00Z', ZONE)).toBe('10:30');
});

test('a queued row due before the server time is no longer «scheduled for»', () => {
  const row = {
    status: 'queued',
    scheduled_for: '2026-10-02T06:00:00Z',
    error_code: null,
  } as const;
  expect(queuedLine(row, ZONE)).toBeNull();
  const later = { ...row, scheduled_for: '2026-10-02T12:00:00Z' };
  expect(queuedLine(later, ZONE)).toBe(t.messages.queuedFor.replace('{time}', '15:00'));
});
