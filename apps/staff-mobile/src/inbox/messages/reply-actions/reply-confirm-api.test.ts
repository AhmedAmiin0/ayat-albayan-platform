import { confirmReplyLesson } from './reply-confirm-api';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const ID = 'a1000000-0000-4000-8000-000000000002';
const MOVED = { id: ID, starts_at: '2099-10-04T14:00:00.000Z', status: 'confirmed' };

beforeEach(() => mockApi.reset('write'));

test.each([
  ['sales', `/sales/lessons/${ID}/confirm`],
  ['admin', `/lessons/${ID}/confirm`],
] as const)('%s confirms on its own route', async (route, path) => {
  mockApi.onWrite(() => ({}));
  await expect(confirmReplyLesson({ lessonId: ID, route })).rejects.toThrow();
  expect(mockApi.writes()).toContainEqual({ method: 'POST', path: path, body: undefined });
});

test('sales gets the moved lesson back, parsed strictly', async () => {
  mockApi.onWrite(() => MOVED);
  await expect(confirmReplyLesson({ lessonId: ID, route: 'sales' })).resolves.toEqual(MOVED);
});
