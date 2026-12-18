import { QueryClient } from '@tanstack/react-query';
import { answerAttend } from './attend-answer';

// docs/76 §5: the attend button on the family's ask or ring is the portal confirm, then a refresh.
const mockConfirm = jest.fn(async (_input: unknown) => ({}));
jest.mock('@/portal', () => ({ portalLessonSend: { confirm: (i: unknown) => mockConfirm(i) } }));

const S = '11111111-1111-4111-8111-111111111111';
const L = '22222222-2222-4222-8222-222222222222';
const response = (actionIdentifier: string, data: Record<string, string>) => ({
  actionIdentifier,
  notification: { request: { content: { data } } },
});
const AT = '2026-12-21T12:00:00.000Z';
const ring = { kind: 'lesson_attend_ring', lessonId: L, startsAt: AT, studentId: S };
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => jest.clearAllMocks());

test('«سأحضر» confirms that student’s lesson at the time asked about, then refreshes', async () => {
  const client = new QueryClient();
  const refresh = jest.spyOn(client, 'invalidateQueries');
  answerAttend(response('attend_yes', ring) as never, client);
  await flush();
  expect(mockConfirm).toHaveBeenCalledWith({ studentId: S, lessonId: L, expectedStartsAt: AT });
  expect(refresh).toHaveBeenCalled();
});

test('the body tap, «لن أحضر», no student or no response confirms nothing; a refusal is silent', async () => {
  const client = new QueryClient();
  answerAttend(response('expo.modules.notifications.actions.DEFAULT', ring) as never, client);
  answerAttend(response('attend_no', ring) as never, client);
  const noStudent = { kind: 'lesson_attend_ask', lessonId: L, startsAt: AT };
  answerAttend(response('attend_yes', noStudent) as never, client);
  answerAttend(null, client);
  expect(mockConfirm).not.toHaveBeenCalled();
  mockConfirm.mockRejectedValueOnce(new Error('409'));
  answerAttend(response('attend_yes', ring) as never, client);
  await expect(flush()).resolves.toBeUndefined();
});
