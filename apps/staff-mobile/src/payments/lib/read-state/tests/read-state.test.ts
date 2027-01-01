import { ApiError } from '@ab/mobile-kit';
import { readStateOf, waitsFor } from '@/payments/lib/read-state';

const refused = new ApiError(500);
const dropped = new TypeError('Network request failed');

test.each([
  ['read', { error: null, fetchStatus: 'idle' }, 'current'],
  ['on its way', { error: null, fetchStatus: 'fetching' }, 'reading'],
  ['on its way again after a failure', { error: refused, fetchStatus: 'fetching' }, 'reading'],
  ['waiting for the network', { error: null, fetchStatus: 'paused' }, 'offline'],
  ['refused by the server', { error: refused, fetchStatus: 'idle' }, 'failed'],
  ['without an answer', { error: dropped, fetchStatus: 'idle' }, 'offline'],
] as const)('a read that is %s: %j is %s', (_what, read, state) => {
  expect(readStateOf(read)).toBe(state);
});

test('a new payment waits for current figures', () => {
  expect(waitsFor('current', false)).toEqual({ unread: false, reading: false });
  expect(waitsFor('reading', false)).toEqual({ unread: false, reading: true });
  expect(waitsFor('failed', false)).toEqual({ unread: true, reading: false });
  expect(waitsFor('offline', false)).toEqual({ unread: true, reading: false });
});

test('a payment sent before waits for nothing', () => {
  for (const read of ['current', 'reading', 'failed', 'offline'] as const)
    expect(waitsFor(read, true)).toEqual({ unread: false, reading: false });
});
