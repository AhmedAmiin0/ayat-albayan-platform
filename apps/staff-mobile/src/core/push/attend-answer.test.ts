import type * as Notifications from 'expo-notifications';
import { createTestQueryClient } from '@/test/query';
import { answerAttend } from '@/core/push/attend-answer';
import { bySend, mockCall } from '@ab/testing/mock-call';

// docs/76 §5: the attend button on the teacher's ask or ring is her own confirm, then a refresh.
const mockSend = jest.fn(async () => ({}));
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => mockSend(...(args as []))));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = '11111111-1111-4111-8111-111111111111';
const AT = '2026-12-21T12:00:00.000Z';
const response = (actionIdentifier: string, kind = 'lesson_attend_ring') =>
  ({
    actionIdentifier,
    notification: { request: { content: { data: { kind, lessonId: LESSON, startsAt: AT } } } },
  }) as unknown as Notifications.NotificationResponse;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => jest.clearAllMocks());

test('«سأحضر» confirms that lesson at the time it asked about, and refreshes her lessons', async () => {
  const client = createTestQueryClient();
  const refresh = jest.spyOn(client, 'invalidateQueries');
  answerAttend({ tree: 'teacher', response: response('attend_yes'), client });
  await flush();
  const path = `/teachers/me/lessons/${LESSON}/confirm-attendance`;
  expect(mockSend).toHaveBeenCalledWith('POST', path, { expectedStartsAt: AT });
  expect(refresh).toHaveBeenCalled();
});

test('the body tap, «لن أحضر», another tree or another kind confirms nothing', async () => {
  const client = createTestQueryClient();
  answerAttend({ tree: 'teacher', response: response('expo.modules.notifications.actions.DEFAULT'), client });
  answerAttend({ tree: 'teacher', response: response('attend_no'), client });
  answerAttend({ tree: 'admin', response: response('attend_yes'), client });
  answerAttend({ tree: 'teacher', response: response('attend_yes', 'lesson_starting'), client });
  answerAttend({ tree: 'teacher', response: null, client });
  await flush();
  expect(mockSend).not.toHaveBeenCalled();
});

test('a refused confirm (the lesson started) is silent', async () => {
  mockSend.mockRejectedValueOnce(new Error('409'));
  const client = createTestQueryClient();
  answerAttend({ tree: 'teacher', response: response('attend_yes'), client });
  await expect(flush()).resolves.toBeUndefined();
});
