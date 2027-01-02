import { setViewerPersonTz, viewerTz } from '@ab/client-core';
import type { Session } from '@supabase/supabase-js';
import { queryClient } from '../lib/query/query-client';
import { verifyRole } from './verify-role';

// The root takes its screens down while a signed-in person's zone is not the one on screen, so the
// zone has to be there before the gate opens: a sign-in on a link's screen would lose the link.

const mockRead = jest.fn();
jest.mock('../lib/http/api', () => ({
  ...jest.requireActual('../lib/http/api'),
  call: (request: unknown) => mockRead(request),
}));
jest.mock('../lib/http/supabase', () => ({
  supabase: { auth: { signOut: async () => ({ error: null }) } },
}));

const session = { access_token: '' } as Session;
const zoneAfter = async (me: object) => {
  mockRead.mockResolvedValue(me);
  await verifyRole(session);
  return viewerTz();
};

beforeEach(() => {
  queryClient.clear();
  setViewerPersonTz('Asia/Dubai');
});
afterAll(() => setViewerPersonTz(null));

test('the person’s own zone is on screen by the time their role is known', async () => {
  expect(await zoneAfter({ role: 'teacher', tz: 'Africa/Cairo' })).toBe('Africa/Cairo');
});

test('a person with no zone of their own reads in the phone’s, not in the last person’s', async () => {
  expect(await zoneAfter({ role: 'teacher', tz: null })).toBe('Asia/Riyadh');
});

test('a login this app refuses changes no zone', async () => {
  expect(await zoneAfter({ role: 'guardian', tz: 'Africa/Cairo' })).toBe('Asia/Dubai');
});
