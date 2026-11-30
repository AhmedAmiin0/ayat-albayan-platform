import { formatPhone } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { ApiError, t, ltr } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { details } from '@/sales/sales/student/fixtures';
import { SalesStudentScreen } from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'st1' }),
}));

const s = t.sales.student;
const SIGNED = { url: 'https://storage/x.pdf', expires_at: '2026-10-27T16:00:00.000Z' };
beforeEach(() => mockApi.reset('read'));

test('her student: the current subscription with its dates and lessons, the past one folded', async () => {
  mockApi.onRead(() => details());
  await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/sales/students/st1' });
  expect(screen.getByText(`${ltr('AB-0183')} · ${ltr(formatPhone('+201001112223'))}`)).toBeTruthy();
  expect(screen.getByText(s.current)).toBeTruthy();
  expect(
    screen.getByText(t.sales.history.starts.replace('{date}', ltr('2026-10-01'))),
  ).toBeTruthy();
  expect(
    screen.getByText(t.sales.history.renews.replace('{date}', ltr('2026-11-01'))),
  ).toBeTruthy();
  expect(
    screen.getByText(
      `${t.sales.history.used.replace('{used}', '3').replace('{total}', '8')} · ${t.sales.history.remaining.replace('{n}', '5')}`,
    ),
  ).toBeTruthy();
  // The past subscription is folded until asked for.
  expect(screen.queryByText(t.sales.history.ended.replace('{date}', ltr('2026-09-29')))).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: s.showPast.replace('{n}', '1') }));
  expect(screen.getByText(t.sales.history.ended.replace('{date}', ltr('2026-09-29')))).toBeTruthy();
  expect(screen.getByRole('button', { name: s.hidePast })).toBeTruthy();
  expect(screen.queryByText(/SAR|USD|EGP|\+\d{6,}/)).toBeNull();
});

test("attendance: the totals and one chip per past lesson; reports as the teacher's rows with the PDF", async () => {
  mockApi.onRead(async ({ path }) => (path.endsWith('/pdf') ? SIGNED : details()));
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await renderWithQuery(<SalesStudentScreen />);
  await screen.findByRole('header', { name: 'يوسف أحمد' });
  expect(
    screen.getByText(
      s.totals
        .replace('{present}', '1')
        .replace('{absent}', '1')
        .replace('{excused}', '0')
        .replace('{cancelled}', '1'),
    ),
  ).toBeTruthy();
  expect(screen.getByText(s.kind.present)).toBeTruthy();
  expect(screen.getByText(s.kind.absent)).toBeTruthy();
  expect(screen.getByText(s.kind.cancelled)).toBeTruthy();
  expect(
    screen.getByText(
      `${t.reports.lessonNoShort.replace('{n}', '12')} · ${t.enums.grade.excellent}`,
    ),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.reports.downloadPdf }));
  await waitFor(() => expect(open).toHaveBeenCalledWith('https://storage/x.pdf'));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/sales/students/st1/reports/r1/pdf',
  });
});

test('empty: no subscription, no past lesson, no report', async () => {
  mockApi.onRead(() =>
    details({
      subscriptions: [],
      current_id: null,
      attendance: {
        items: [],
        totals: { present: 0, absent: 0, excused: 0, cancelled: 0, unmarked: 0 },
      },
      reports: { items: [], total: 0 },
    }),
  );
  await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByText(s.noSubscription)).toBeTruthy();
  expect(screen.getByText(s.noAttendance)).toBeTruthy();
  expect(screen.getByText(t.reports.noReports)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /\(\d+\)/ })).toBeNull();
});

test("loading, then another family's student (404) reads «not yours»; another failure the load error with retry", async () => {
  let fail: (e: Error) => void = () => undefined;
  mockApi.onRead(
    () =>
      new Promise((_, reject) => {
        fail = reject;
      }),
  );
  const first = await renderWithQuery(<SalesStudentScreen />);
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
  fail(new ApiError(404, { code: 'student_not_found' }));
  expect(await screen.findByText(s.notFound)).toBeTruthy();
  await first.unmount();
  mockApi.onRead(() => Promise.reject(new Error('offline')));
  await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByText(t.sales.loadFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
});

test('the guardian phone is under the name and «محادثة ولي الأمر» opens that family’s chat in the sales inbox', async () => {
  mockApi.onRead(() => details());
  await renderWithQuery(<SalesStudentScreen />);
  await fireEvent.press(
    await screen.findByRole('button', { name: `${s.chat} ${ltr(formatPhone('+201001112223'))}` }),
  );
  expect(router.push).toHaveBeenCalledWith('/sales/inbox/thread/%2B201001112223');
});

test('no guardian phone: the code alone under the name, no chat button', async () => {
  const d = details();
  mockApi.onRead(() => ({ ...d, student: { ...d.student, guardian_phone: null } }));
  await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByText(ltr('AB-0183'))).toBeTruthy();
  expect(screen.queryByText(s.chat, { exact: false })).toBeNull();
});
