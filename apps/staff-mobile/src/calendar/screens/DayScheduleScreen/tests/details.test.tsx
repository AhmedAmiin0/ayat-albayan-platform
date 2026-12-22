import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { uuidFor } from '@/today/testing/answered';
import { ApiError, t } from '@ab/mobile-kit';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import { DayScheduleScreen } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen';
import { answeredOverview, OVERVIEW, THIS_WEEK } from '@/calendar/overview/overview-fixtures';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  mockApiFetch.mockImplementation(async (path: string) => {
    if (path === THIS_WEEK) return answeredOverview(OVERVIEW);
    if (path.startsWith('/lessons/overview')) return answeredOverview({ ...OVERVIEW, lessons: [] });
    throw new ApiError(404);
  });
  // Thursday 1 Oct 2026, 14:00 in Riyadh: the 16:00 lesson is still to confirm, its room shut.
  jest.useFakeTimers({ now: new Date('2026-10-01T11:00:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

const openRow = (who: string) =>
  screen.findByRole('button', { name: t.lessons.sheet.openRow.replace('{names}', who) });
const sheetOpen = () => screen.queryByText(t.lessons.sheet.about) !== null;

test('a tap on the row opens «تفاصيل الحلقة» with the admin’s actions for that lesson', async () => {
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await fireEvent.press(await openRow('يوسف أحمد'));
  expect(screen.getByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  expect(screen.getByText(t.lessons.sheet.about)).toBeTruthy();
  expect(screen.getByText(new RegExp(`16:00 ${t.schedule.viewerTime}$`))).toBeTruthy();
  // The row keeps its lead (confirm); the sheet is the full lesson view with every action.
  expect(screen.getAllByRole('button', { name: `${t.today.confirm} — يوسف أحمد` })).toHaveLength(2);
  for (const label of [t.today.cancel, t.lessons.rescheduleSubmit]) {
    expect(screen.getAllByRole('button', { name: `${label} — يوسف أحمد` })).toHaveLength(1);
  }
});

test('⋯ opens the same details sheet as a tap on the row', async () => {
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: `${t.common.more} — يوسف أحمد` }),
  );
  expect(screen.getByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  expect(screen.getByText(t.lessons.sheet.about)).toBeTruthy();
});

test('a row’s own button fires its action and does not open the sheet', async () => {
  mockApiSend.mockResolvedValue({});
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: `${t.today.confirm} — يوسف أحمد` }),
  );
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/lessons/${uuidFor('l-pending')}/confirm`);
  expect(sheetOpen()).toBe(false);
});

test('«تأكيد» inside the sheet confirms, and the sheet shows the new status at once', async () => {
  mockApiSend.mockReturnValue(new Promise(() => undefined));
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await fireEvent.press(await openRow('يوسف أحمد'));
  const [, inSheet] = screen.getAllByRole('button', { name: `${t.today.confirm} — يوسف أحمد` });
  if (!inSheet) throw new Error('no sheet confirm');
  await fireEvent.press(inSheet);
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/lessons/${uuidFor('l-pending')}/confirm`);
  await waitFor(() => expect(screen.getAllByText(t.enums.lessonStatus.confirmed)).toHaveLength(3));
});

test('«غيّر الميعاد» from the sheet opens the reschedule sheet over it; «إغلاق» closes the details', async () => {
  mockApiFetch.mockImplementation(async (path: string) => {
    if (path === THIS_WEEK) return answeredOverview(OVERVIEW);
    if (path.startsWith('/booking/slots'))
      return { teacher_tz: 'Africa/Cairo', step_min: 45, slots: [] };
    throw new ApiError(404);
  });
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await fireEvent.press(await openRow('يوسف أحمد'));
  await fireEvent.press(
    screen.getByRole('button', { name: `${t.lessons.rescheduleSubmit} — يوسف أحمد` }),
  );
  await waitFor(() =>
    expect(screen.getByRole('header', { name: t.lessons.rescheduleTitle })).toBeTruthy(),
  );
  const closes = screen.getAllByRole('button', { name: t.common.close });
  const first = closes[0];
  if (!first) throw new Error('no close');
  await fireEvent.press(first);
  await waitFor(() => expect(sheetOpen()).toBe(false));
});
