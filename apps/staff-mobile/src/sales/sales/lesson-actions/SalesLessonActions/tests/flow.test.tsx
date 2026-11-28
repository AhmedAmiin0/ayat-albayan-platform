import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ApiError, t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { fakeNow } from '@/test/fake-now';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import { SAT_17, SLOTS } from '@/teaching/reschedule/fixtures';
import { scheduleLesson, teacher } from '@/sales/sales/testing/fixtures';
import { SalesScheduleScreen } from '@/sales/sales/screens/SalesScheduleScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

// An academy that requires lesson confirmation; the no-confirm case has its own test.
const NOW = new Date('2026-10-01T13:20:00Z');
const MINE = scheduleLesson({
  id: 'l2',
  starts_at: '2026-10-01T15:00:00.000Z',
  ends_at: '2026-10-01T15:45:00.000Z',
  status: 'scheduled',
  students: [{ id: 'st3', code: 'AB-0200', name: 'سلمى', mine: true }],
});
const OTHERS = scheduleLesson({
  id: 'l3',
  starts_at: '2026-10-01T16:00:00.000Z',
  ends_at: '2026-10-01T16:45:00.000Z',
});

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) =>
    path === '/sales/teachers'
      ? [teacher()]
      : path.startsWith('/sales/booking/slots')
        ? SLOTS
        : { date: '2026-10-01', lessons: [MINE, OTHERS] },
  );
  mockApi.reset('write');
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

const open = async (who: string) => {
  // The sales tree (SalesTabs wraps its screens in TreeBaseProvider '/sales').
  const client = confirmingQueryClient();
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <SalesScheduleScreen />
    </TreeBaseProvider>,
    client,
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: t.lessons.sheet.openRow.replace('{names}', who) }),
  );
  await screen.findByRole('header', { name: who });
};
const a = t.sales.lessonActions;

test("her student's lesson: «تغيير الموعد» and «إلغاء الحلقة», not «للاطلاع فقط»; the name opens «تفاصيل الطالب»", async () => {
  await open('سلمى');
  expect(screen.getByRole('button', { name: a.reschedule })).toBeTruthy();
  expect(screen.getByRole('button', { name: a.cancel })).toBeTruthy();
  expect(screen.queryByText(t.lessons.sheet.readOnly)).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', { name: t.lessons.sheet.openStudent.replace('{name}', 'سلمى') }),
  );
  expect(router.push).toHaveBeenCalledWith('/sales/students/st3', { withAnchor: true });
});

test("another family's lesson (owner 2026-10-28): both actions, no «للاطلاع فقط», the name opens «تفاصيل الطالب»", async () => {
  await open('يوسف أحمد');
  expect(screen.getByRole('button', { name: a.reschedule })).toBeTruthy();
  expect(screen.getByRole('button', { name: a.cancel })).toBeTruthy();
  expect(screen.queryByText(t.lessons.sheet.readOnly)).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', {
      name: t.lessons.sheet.openStudent.replace('{name}', 'يوسف أحمد'),
    }),
  );
  expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/sales\/students\//), {
    withAnchor: true,
  });
});

test('cancel without a reason posts {} to her route; the lesson reads cancelled', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    status: 'cancelled_by_admin',
  }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  expect(screen.getByText(a.cancelTitle)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: a.confirmCancel }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l2/cancel',
      body: {},
    }),
  );
  expect(await screen.findByText(a.cancelled)).toBeTruthy();
});

test('while the cancel form is open «تأكيد الحلقة» is hidden: «تأكيد الإلغاء» is the one path until «رجوع»', async () => {
  await open('سلمى');
  expect(screen.getByRole('button', { name: a.confirm })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  expect(screen.getByRole('button', { name: a.confirmCancel })).toBeTruthy();
  expect(screen.queryByRole('button', { name: a.confirm })).toBeNull();
  // The form's back button; the screen header's own comes first.
  const back = screen.getAllByRole('button', { name: t.common.back }).pop();
  if (!back) throw new Error('no «رجوع»');
  await fireEvent.press(back);
  expect(screen.getByRole('button', { name: a.confirm })).toBeTruthy();
});

test('a typed reason is sent trimmed', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    status: 'cancelled_by_admin',
  }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  await fireEvent.changeText(screen.getByLabelText(a.reason), '  سفر الأسرة ');
  await fireEvent.press(screen.getByRole('button', { name: a.confirmCancel }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l2/cancel',
      body: { reason: 'سفر الأسرة' },
    }),
  );
});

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
