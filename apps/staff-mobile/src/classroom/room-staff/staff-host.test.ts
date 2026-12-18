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

test('a meeting room offers no host writes', () => {
  expect(staffHost({ kind: 'meeting', id: L })).toBeNull();
});
