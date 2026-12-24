import { setViewerPersonTz } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { salesScheduleView } from '@/calendar';
import { fakeNow } from '@/test/fake-now';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import { teacher } from '@/sales/sales/testing/fixtures';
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

const isRange = (path: string) => path.startsWith('/sales/schedule/range');
const dayReads = () => mockApi.reads().filter((r) => r.path.startsWith('/sales/schedule?'));

beforeEach(() => {
  mockApi.reset('read');
  setViewerPersonTz('Africa/Cairo');
  // Thursday 24 December at 23:30 in Cairo, already 00:30 Friday 25 December in Riyadh.
  fakeNow(new Date('2026-12-24T21:30:00.000Z'));
  mockApi.onRead(async ({ path }) => {
    if (path === '/sales/teachers') return [teacher()];
    if (isRange(path)) return { from: '', to: '', lessons: [] };
    if (path.startsWith('/sales/schedule?')) return { date: '2026-12-25', lessons: [] };
    throw new ApiError(404);
  });
});
afterEach(() => {
  jest.useRealTimers();
  setViewerPersonTz(null);
});

test('the day pages by the Riyadh day', async () => {
  salesScheduleView.setState({ period: 'day' });
  await renderWithQuery(<SalesScheduleScreen />, confirmingQueryClient());
  await screen.findByRole('radio', { name: t.schedule.viewDay, checked: true });
  expect(dayReads().map((r) => r.path)).toContainEqual('/sales/schedule?date=2026-12-25');
});

test('the week marks the viewer’s today, not the Riyadh day already begun', async () => {
  salesScheduleView.setState({ period: 'week' });
  await renderWithQuery(<SalesScheduleScreen />, confirmingQueryClient());
  const head = await screen.findByTestId('calendar-head-2026-12-24');
  expect(head.props.accessibilityLabel).toContain(t.schedule.today);
  const tomorrow = screen.getByTestId('calendar-head-2026-12-25');
  expect(tomorrow.props.accessibilityLabel).not.toContain(t.schedule.today);
});

test('the month marks the viewer’s today', async () => {
  salesScheduleView.setState({ period: 'month' });
  await renderWithQuery(<SalesScheduleScreen />, confirmingQueryClient());
  const cell = await screen.findByTestId('calendar-day-2026-12-24');
  expect(cell).toContainElement(screen.getByTestId('calendar-today'));
});

test('the polled day query stops while the week is shown', async () => {
  salesScheduleView.setState({ period: 'day' });
  const client = confirmingQueryClient();
  await renderWithQuery(<SalesScheduleScreen />, client);
  await fireEvent.press(await screen.findByRole('radio', { name: t.schedule.viewWeek }));
  await screen.findByTestId('calendar-head-2026-12-24');
  expect(dayReads().map((r) => r.path)).not.toContainEqual('/sales/schedule?date=2026-12-24');
  const queries = client.getQueryCache().findAll({ queryKey: ['sales', 'schedule'] });
  const days = queries.filter((q) => q.queryKey[2] !== 'range');
  expect(days.every((q) => !q.isActive())).toBe(true);
});
