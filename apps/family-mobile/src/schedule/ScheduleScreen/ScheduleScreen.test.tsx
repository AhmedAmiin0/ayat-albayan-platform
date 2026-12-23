import { currentServerNow } from '@ab/client-core';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { lesson, student } from '@/portal/portal.fixtures';
import { ScheduleScreen } from './ScheduleScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockAnswers: Record<string, unknown> = {};
const mockApi = mockCall();
mockApi.onRead(async ({ path }) => {
  const answer = mockAnswers[path.split('?')[0] ?? ''];
  if (answer instanceof Error) throw answer;
  return answer;
});
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const S = t.portal.app.schedule;
const kid = student({ id: 's1', contact_is_self: true });
const LESSONS = '/portal/students/s1/lessons';
const asStudent = (lessons: unknown) => {
  mockAnswers['/portal/me'] = { kind: 'student', students: [kid], renew_url: null };
  mockAnswers[LESSONS] = lessons;
};
const show = () => renderWithQuery(<ScheduleScreen />, freshQueryClient());
const lessonsAsked = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .filter(([path]) => path.startsWith(LESSONS));

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.spyOn(Date, 'now').mockRestore());

test("a student's own week: «my schedule», this week, and its lessons by day", async () => {
  asStudent({ lessons: [lesson(currentServerNow(), 0, { id: 'a' })] });
  await show();
  expect(await screen.findByText(S.mine)).toBeTruthy();
  expect(screen.getByText(S.thisWeek)).toBeTruthy();
  expect(await screen.findByRole('header', { name: /اليوم/ })).toBeTruthy();
  expect(screen.queryByText(S.empty)).toBeNull();
});

test('a week with no lessons shows the empty note; next moves to next week', async () => {
  asStudent({ lessons: [] });
  await show();
  expect(await screen.findByText(S.empty)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: S.next }));
  expect(await screen.findByText(S.nextWeek)).toBeTruthy();
});

test('a failed read offers a retry, which reads the lessons again', async () => {
  asStudent(new Error('down'));
  await show();
  const retry = await screen.findByRole('button', { name: t.mobile.retry });
  const before = lessonsAsked().length;
  await fireEvent.press(retry);
  expect(lessonsAsked().length).toBeGreaterThan(before);
});

test("a guardian's only child: the plain schedule title, not «my schedule»", async () => {
  mockAnswers['/portal/me'] = {
    kind: 'guardian',
    students: [student({ id: 's1' })],
    renew_url: null,
  };
  mockAnswers[LESSONS] = { lessons: [] };
  await show();
  expect(await screen.findByText(S.empty)).toBeTruthy();
  expect(screen.getByText(S.title)).toBeTruthy();
  expect(screen.queryByText(S.mine)).toBeNull();
});

test('offline after the week was read: the cached lessons stay, not an error', async () => {
  asStudent({ lessons: [lesson(currentServerNow(), 0, { id: 'a' })] });
  const client = freshQueryClient();
  await renderWithQuery(<ScheduleScreen />, client);
  expect(await screen.findByRole('header', { name: /اليوم/ })).toBeTruthy();
  mockAnswers[LESSONS] = new Error('offline');
  await act(async () => {
    await client.refetchQueries();
    await new Promise((settle) => setTimeout(settle, 50));
  });
  expect(screen.getByRole('header', { name: /اليوم/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.mobile.retry })).toBeNull();
});

test('/portal/me fails with nothing cached: a retry, never an endless skeleton', async () => {
  mockAnswers['/portal/me'] = new Error('down');
  await show();
  expect(await screen.findByRole('button', { name: t.mobile.retry })).toBeTruthy();
});

test("a lesson after the student's midnight sits under the student's day, not the phone's", async () => {
  // Wednesday 12:00 on the phone (Riyadh), 23:00 for the student; the lesson is on Thursday 00:30.
  const now = new Date('2026-11-04T09:00:00Z');
  jest.spyOn(Date, 'now').mockReturnValue(now.getTime());
  asStudent({ lessons: [lesson(now, 90, { id: 'a' })] });
  mockAnswers['/portal/me'] = {
    kind: 'student',
    students: [{ ...kid, tz: 'Pacific/Kiritimati' }],
    renew_url: null,
  };
  await show();
  expect(await screen.findByRole('header', { name: /الخميس/ })).toBeTruthy();
  expect(screen.queryByRole('header', { name: /اليوم/ })).toBeNull();
});
