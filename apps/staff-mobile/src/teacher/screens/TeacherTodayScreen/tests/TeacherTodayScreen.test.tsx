import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import { answer, evening, held, later, NOW, saturday } from '@/teacher/today/testing/day-fixtures';
import { counted } from '@ab/core';
import { shortDate } from '@/today';
import { TeacherTodayScreen } from '@/teacher/screens/TeacherTodayScreen/TeacherTodayScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (h: string) => mockPush(h), navigate: (h: string) => mockNavigate(h) },
}));
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T14:00:00Z'),
}));

const DAY = 86_400_000;
const lessonGets = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map(([p]) => String(p))
    .filter((p) => p.startsWith('/teachers/me/lessons'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(byPath(answer([later, held, evening, saturday])));
});

test('the short date, no zone line, the hero and one row; no due block (2026-11-14)', async () => {
  await renderWithQuery(<TeacherTodayScreen />, confirmingQueryClient());
  const hero = within(await screen.findByTestId('teacher-hero-actions'));
  expect(screen.getByText(shortDate(NOW))).toBeTruthy();
  expect(screen.queryByText(/الأوقات بتوقيتك/)).toBeNull();
  expect(hero.getByRole('button', { name: t.teacherBoard.confirm })).toBeTruthy();
  expect(hero.getByRole('button', { name: t.teacherDash.join })).toBeTruthy();
  expect(screen.queryByTestId('due-reports')).toBeNull();
  expect(mockApi.reads()).not.toContainEqual({
    method: 'GET',
    path: '/teachers/me/pending-reports',
  });
  expect(within(screen.getByTestId('today-rest')).getByText('سلمى علي')).toBeTruthy();
  // Cancel lives in the sheet, never on a row; tomorrow's lesson is not shown.
  expect(screen.queryByText('جلسات مباشرة')).toBeNull();
  expect(screen.queryByRole('button', { name: t.teacherBoard.cancel })).toBeNull();
  expect(screen.queryByText('ريم سالم')).toBeNull();
});

test('ONE lessons GET, on the 15-day aheadWindow from the padded day start', async () => {
  await renderWithQuery(<TeacherTodayScreen />, confirmingQueryClient());
  await screen.findByTestId('teacher-hero-actions');
  const [url, ...more] = lessonGets();
  expect(more).toHaveLength(0);
  const query = new URLSearchParams((url ?? '').split('?')[1]);
  const from = Date.parse(query.get('from') ?? '');
  expect(Date.parse(query.get('to') ?? '') - from).toBe(15 * DAY);
  expect(new Date(from).toISOString()).toMatch(/T10:00:00\.000Z$/);
});

test('an ended row keeps its report lead; it opens the form in «اليوم»’s own stack', async () => {
  await renderWithQuery(<TeacherTodayScreen />, confirmingQueryClient());
  await fireEvent.press(await screen.findByRole('button', { name: counted(t.today.endedFold, 1) }));
  await fireEvent.press(screen.getByRole('button', { name: t.reports.open }));
  expect(mockPush).toHaveBeenCalledWith(`/teacher/today/report/${held.id}`);
});

test('«سأحضر» on the hero is optimistic: «حضورك مؤكَّد» before the answer', async () => {
  mockApi.onWrite(() => new Promise(() => undefined));
  await renderWithQuery(<TeacherTodayScreen />, confirmingQueryClient());
  const hero = within(await screen.findByTestId('teacher-hero-actions'));
  await fireEvent.press(hero.getByRole('button', { name: t.teacherBoard.confirm }));
  expect(await screen.findByText(t.teacherBoard.confirmedChip)).toBeTruthy();
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: `/teachers/me/lessons/${later.id}/confirm-attendance`,
    body: undefined,
  });
});

test('no lessons today: «لا توجد حلقات اليوم», the next one, and «افتح جدولي»', async () => {
  mockApi.onRead(byPath(answer([saturday], [])));
  await renderWithQuery(<TeacherTodayScreen />, confirmingQueryClient());
  const end = within(await screen.findByTestId('teacher-day-end'));
  expect(end.getByText(t.teacherDash.noLessonsToday)).toBeTruthy();
  expect(end.getByText(/ريم سالم/)).toBeTruthy();
  await fireEvent.press(end.getByRole('button', { name: t.teacherToday.openSchedule }));
  expect(mockNavigate).toHaveBeenCalledWith('/teacher/schedule');
});

test('every lesson ended and nothing ahead: «انتهت حلقات اليوم» and «لا توجد حلقات…»', async () => {
  mockApi.onRead(byPath(answer([held])));
  await renderWithQuery(<TeacherTodayScreen />, confirmingQueryClient());
  const end = within(await screen.findByTestId('teacher-day-end'));
  expect(end.getByText(t.today.quietTitle)).toBeTruthy();
  expect(end.getByText(t.teacherToday.noneSoon)).toBeTruthy();
});

test('the lessons read failed with nothing saved: the error with a retry', async () => {
  mockApi.onRead(async ({ path: p }) => {
    if (p.startsWith('/teachers/me/lessons')) throw new Error('down');
    return [];
  });
  await renderWithQuery(<TeacherTodayScreen />, confirmingQueryClient());
  expect(await screen.findByText(t.teacherDash.loadError)).toBeTruthy();
  expect(screen.queryByTestId('teacher-day-end')).toBeNull();
  const before = lessonGets().length;
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  await waitFor(() => expect(lessonGets().length).toBeGreaterThan(before));
});
