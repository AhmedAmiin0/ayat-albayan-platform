import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { confirmingQueryClient } from '@/test/query';
import { SAT_17 } from '@/teaching/reschedule/fixtures';
import { teacher } from '@/sales/sales/testing/fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { flowRead, openSheet } from './sales-lesson.fixtures';
import { MINE, NOW } from './sales-lesson.data';
// The sheet's chat button reads the student file (DetailsChat tests); here reads answer the day.
jest.mock('@/calendar/details/DetailsChat', () => ({ DetailsChat: () => null }));

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

// An academy that requires lesson confirmation: moving a lesson, and one that has ended.
beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) => flowRead(path));
  mockApi.reset('write');
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

const open = (who: string) => openSheet(who, confirmingQueryClient());
const a = t.sales.lessonActions;

test("reschedule: her scoped slots, one lesson only, then the admin's success panel", async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    starts_at: SAT_17,
    status: 'scheduled',
  }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.reschedule }));
  await fireEvent.press(await screen.findByRole('radio', { name: '17:00' }));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: expect.stringMatching(
      /^\/sales\/booking\/slots\?teacherId=t1&.*studentIds=st3.*&lessonId=l2/,
    ),
  });
  expect(screen.queryByRole('radio', { name: t.lessons.scope.rule })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.lessons.rescheduleSubmit }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l2/reschedule',
      body: { startsAt: SAT_17 },
    }),
  );
  expect(await screen.findByText(t.lessons.rescheduled)).toBeTruthy();
});

test('«تم» after a move closes «تفاصيل الحلقة» too: no old time with live actions left behind', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    starts_at: SAT_17,
    status: 'scheduled',
  }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.reschedule }));
  await fireEvent.press(await screen.findByRole('radio', { name: '17:00' }));
  await fireEvent.press(screen.getByRole('button', { name: t.lessons.rescheduleSubmit }));
  await fireEvent.press(await screen.findByRole('button', { name: t.reschedule.done }));
  await waitFor(() => expect(screen.queryByRole('header', { name: 'سلمى' })).toBeNull());
  expect(screen.queryByRole('button', { name: a.reschedule })).toBeNull();
  expect(screen.queryByRole('button', { name: a.cancel })).toBeNull();
});

test('a refusal from the API says why (409 lesson_ended)', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'lesson_ended' })));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.reschedule }));
  await fireEvent.press(await screen.findByRole('radio', { name: '17:00' }));
  await fireEvent.press(screen.getByRole('button', { name: t.lessons.rescheduleSubmit }));
  expect(await screen.findByText(t.lessons.error.lesson_ended)).toBeTruthy();
});

test('a lesson that has ended: no move or cancel, «تصحيح حالة الحلقة» instead', async () => {
  const ended = {
    ...MINE,
    id: 'l0',
    starts_at: '2026-10-01T12:00:00.000Z',
    ends_at: '2026-10-01T12:45:00.000Z',
    students: [{ id: 'st4', code: 'AB-0201', name: 'ريم', mine: true }],
  };
  mockApi.onRead(async ({ path }) =>
    path === '/sales/teachers' ? [teacher()] : { date: '2026-10-01', lessons: [ended] },
  );
  await open('ريم');
  expect(screen.queryByRole('button', { name: a.reschedule })).toBeNull();
  expect(screen.queryByRole('button', { name: a.cancel })).toBeNull();
  expect(screen.getByText(t.lessons.correct.outcomeTitle)).toBeTruthy();
  expect(screen.queryByText(t.lessons.sheet.readOnly)).toBeNull();
});
