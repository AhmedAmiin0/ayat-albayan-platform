import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactElement } from 'react';
import { ApiError, t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { renderWithQuery } from '@/test/query';
import { openDownload } from '@/core/lib/http/open-signed';
import { AttendanceLogScreen } from '@/sales/sales/attendance/AttendanceLogScreen/AttendanceLogScreen';
import { dayDateOf } from '@/sales/sales/attendance/attendance-log-text';
import { lessonId, logTable, REPORT_ID } from '@/sales/sales/attendance/fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/http/open-signed', () => ({
  openDownload: jest.fn(async (answer: Promise<{ url: string }>) => {
    await answer;
  }),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'st1' }),
}));

const w = t.sales.student.log;
const SIGNED = { url: 'https://storage/x.pdf', expires_at: '2026-10-27T16:00:00.000Z' };
const openDay = dayDateOf('2026-10-27T15:00:00.000Z', 'Asia/Riyadh');
const openLabel = w.openReport.replace('{date}', openDay);
const inSales = (node: ReactElement) =>
  renderWithQuery(<TreeBaseProvider value="/sales">{node}</TreeBaseProvider>);
beforeEach(() => {
  mockApi.reset('read');
  jest.mocked(router.push).mockClear();
  jest.mocked(openDownload).mockClear();
});

test("her student: only the row with a sent report is a button, and it opens that report's PDF as «التقارير»", async () => {
  mockApi.onRead(async ({ path }) => (path.endsWith('/pdf') ? SIGNED : logTable()));
  await inSales(<AttendanceLogScreen />);
  const rows = await screen.findAllByRole('button', { name: openLabel });
  expect(rows).toHaveLength(1);
  await fireEvent.press(rows[0] ?? screen.getByText(w.sent));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/sales/students/st1/reports/${REPORT_ID}/pdf`,
  });
  expect(openDownload).toHaveBeenCalledTimes(1);
});

test('a PDF not ready yet says so above the table', async () => {
  const notReady = new ApiError(409, { code: 'pdf_not_ready' });
  mockApi.onRead(async ({ path }) => {
    if (path.endsWith('/pdf')) throw notReady;
    return logTable();
  });
  await inSales(<AttendanceLogScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: openLabel }));
  expect(await screen.findByText(t.reports.error.pdf_not_ready)).toBeTruthy();
});

test('not her student (`mine` false): a sent report opens too (owner 2026-10-30)', async () => {
  mockApi.onRead(() => logTable({ mine: false }));
  await inSales(<AttendanceLogScreen />);
  expect(await screen.findByRole('button', { name: openLabel })).toBeTruthy();
});

test("the admin tree: the admin's route, and a sent report opens the admin's report view", async () => {
  mockApi.onRead(() => logTable());
  await renderWithQuery(<AttendanceLogScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: openLabel }));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/students/st1/attendance?with=given_to_stand_in',
  });
  expect(router.push).toHaveBeenCalledWith(`/students/reports/view/${REPORT_ID}`);
});

test('rows are keyed by lesson id (FlashList recycles by key)', async () => {
  mockApi.onRead(() => logTable());
  await inSales(<AttendanceLogScreen />);
  await screen.findByText(w.sent);
  const list = screen.getByLabelText(w.title);
  const keyOf = list.props.keyExtractor as
    | ((row: { lesson_id: string }, i: number) => string)
    | undefined;
  expect(logTable().items.map((r, i) => keyOf?.(r, i))).toEqual([1, 2, 3].map(lessonId));
});

test('loading, then an unknown student (404) says so; another failure the load error with retry', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'student_not_found' })));
  const view = await inSales(<AttendanceLogScreen />);
  expect(await screen.findByText(t.sales.student.notFound)).toBeTruthy();
  await view.unmount();
  mockApi.onRead(() => Promise.reject(new Error('offline')));
  await inSales(<AttendanceLogScreen />);
  expect(await screen.findByText(t.sales.loadFailed)).toBeTruthy();
  mockApi.onRead(() => logTable());
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText(w.sent)).toBeTruthy();
});
