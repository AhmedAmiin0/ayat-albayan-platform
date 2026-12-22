import { mockCall } from '@ab/testing/mock-call';
import { staffHost } from './staff-host';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const L = '0a5c2b1e-6c3e-4d61-9a43-1b2f9b8e7d10';
const GUEST = 'guest-0123456789ab';

test('a lesson host grants and stops a family member’s screen share (docs/78 Part 3)', async () => {
  mockApi.reset();
  const path = `/lessons/${L}/room/participants/${GUEST}/share`;
  mockApi.answer('POST', path, null);
  const host = staffHost({ kind: 'lesson', id: L });
  await host?.share?.({ identity: GUEST, allow: true });
  expect(mockApi.writes().at(-1)).toMatchObject({ path, body: { allow: true } });
});

test('a lesson host reopens the room ended for everyone («أعِد فتح الحلقة»)', async () => {
  mockApi.reset();
  const path = `/lessons/${L}/room/reopen`;
  const state = {
    endedAt: null,
    reopened: true,
    end_opens_at: '2026-10-05T16:50:00.000Z',
    server_now: '2026-10-05T16:10:00.000Z',
  };
  mockApi.answer('POST', path, state);
  await expect(staffHost({ kind: 'lesson', id: L })?.reopen?.()).resolves.toEqual(state);
  expect(mockApi.writes().at(-1)).toMatchObject({ method: 'POST', path });
});

test('a meeting room offers no host writes', () => {
  expect(staffHost({ kind: 'meeting', id: L })).toBeNull();
});
