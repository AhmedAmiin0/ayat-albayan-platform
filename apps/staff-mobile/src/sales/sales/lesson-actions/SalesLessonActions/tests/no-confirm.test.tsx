import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { SalesScheduleLesson } from '@ab/shared';
import { ApiError, t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { fakeNow } from '@/test/fake-now';
import { noConfirmQueryClient, renderWithQuery } from '@/test/query';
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

// No confirmation required (OFF). «Now» 1 Oct 16:20 Riyadh.
const NOW = new Date('2026-10-01T13:20:00Z');
const student = (name: string) => [{ id: `s-${name}`, code: 'AB-0300', name, mine: true }];
const LATER = scheduleLesson({
  id: 'l2',
  starts_at: '2026-10-01T15:00:00.000Z',
  ends_at: '2026-10-01T15:45:00.000Z',
  status: 'scheduled',
  students: student('سلمى'),
});
const ENDED = {
  ...LATER,
  id: 'l0',
  starts_at: '2026-10-01T12:00:00.000Z',
  ends_at: '2026-10-01T12:45:00.000Z',
  students: student('ريم'),
};
const HELD = { ...ENDED, id: 'l9', status: 'completed' as const, students: student('هند') };

const serve = (lessons: SalesScheduleLesson[]) =>
  mockApi.onRead(async ({ path }) =>
    path === '/sales/teachers' ? [teacher()] : { date: '2026-10-01', lessons },
  );

beforeEach(() => {
  serve([LATER, ENDED, HELD]);
  mockApi.reset('write');
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

const open = async (who: string) => {
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <SalesScheduleScreen />
    </TreeBaseProvider>,
    noConfirmQueryClient(),
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: t.lessons.sheet.openRow.replace('{names}', who) }),
  );
  await screen.findByRole('header', { name: who });
};
const a = t.sales.lessonActions;
const c = t.lessons.correct;
const radio = (name: string) => screen.getByRole('radio', { name });

test('a scheduled lesson reads «مجدولة», never «يحتاج تأكيد», and offers no «تأكيد الحلقة»', async () => {
  await open('سلمى');
  expect(screen.getByText(t.lessons.noConfirm.scheduled)).toBeTruthy();
  expect(screen.queryByText(t.enums.lessonStatus.scheduled)).toBeNull();
  expect(screen.queryByRole('button', { name: a.confirm })).toBeNull();
});

test('before the end: «ألغتها الإدارة» by default, or the teacher / the student, sent as `by`', async () => {
  mockApi.onWrite(() => ({ id: 'a1000000-0000-4000-8000-000000000001', status: 'excused' }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  const admin = radio(t.enums.lessonStatus.cancelled_by_admin);
  expect(admin.props.accessibilityState).toMatchObject({ checked: true });
  await fireEvent.press(radio(c.byStudent));
  await fireEvent.press(screen.getByRole('button', { name: a.confirmCancel }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l2/cancel',
      body: { by: 'student' },
    }),
  );
});

test('the default sends by admin with the trimmed reason', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    status: 'cancelled_by_admin',
  }));
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  await fireEvent.changeText(screen.getByLabelText(a.reason), ' سفر ');
  await fireEvent.press(screen.getByRole('button', { name: a.confirmCancel }));
  const body = { reason: 'سفر', by: 'admin' };
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l2/cancel',
      body: body,
    }),
  );
});

test('after the end: «إلغاء الحلقة» stays, the teacher or the student only', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    status: 'cancelled_by_teacher',
  }));
  await open('ريم');
  expect(screen.queryByText(t.lessons.sheet.readOnly)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: a.cancel }));
  expect(screen.queryByRole('radio', { name: t.enums.lessonStatus.cancelled_by_admin })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: a.confirmCancel }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l0/cancel',
      body: { by: 'teacher' },
    }),
  );
});

test('a held lesson: «تصحيح حالة الحلقة» posts { to }, then says it is done', async () => {
  mockApi.onWrite(() => ({ id: 'a1000000-0000-4000-8000-000000000001', status: 'no_show' }));
  await open('هند');
  expect(screen.getByText(c.outcomeTitle)).toBeTruthy();
  expect(screen.queryByRole('button', { name: c.to.completed })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: c.to.no_show }));
  expect(
    screen.getByText(`${c.ask.replace('{to}', c.to.no_show)} ${c.counts.no_show}`),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l9/correct',
      body: { to: 'no_show' },
    }),
  );
  expect(await screen.findByText(c.done)).toBeTruthy();
});

test('a lesson not settled by the job answers 409 not_auto_held, said in words', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'not_auto_held' })));
  await open('هند');
  await fireEvent.press(screen.getByRole('button', { name: c.to.excused }));
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l9/correct',
      body: { to: 'excused' },
    }),
  );
  expect(await screen.findByText(t.lessons.error.not_auto_held)).toBeTruthy();
});
