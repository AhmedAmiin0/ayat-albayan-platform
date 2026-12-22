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
    if (path.startsWith('/booking/slots'))
      return { teacher_tz: 'Africa/Cairo', step_min: 45, slots: [] };
    throw new ApiError(404);
  });
  // Thursday 1 Oct 2026, 14:00 in Riyadh: the 16:00 lesson is still to confirm, its room shut.
  jest.useFakeTimers({ now: new Date('2026-10-01T11:00:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

/** A row action is named with its students. */
const action = (label: string, who: string) =>
  screen.findByRole('button', { name: `${label} — ${who}` });

/** The row's ⋯ opens the details sheet, where every other action lives. */
const more = async (who: string) =>
  fireEvent.press(await action(t.common.more, who));

test('«تأكيد» is in view on the row: «مؤكدة» at once, then the confirm is sent', async () => {
  let resolve: (v: unknown) => void = () => undefined;
  mockApiSend.mockReturnValue(new Promise((r) => (resolve = r)));
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await fireEvent.press(await action(t.today.confirm, 'يوسف أحمد'));
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/lessons/${uuidFor('l-pending')}/confirm`);
  // The row shows confirmed before the server answers.
  await waitFor(() => expect(screen.getAllByText(t.enums.lessonStatus.confirmed)).toHaveLength(2));
  resolve({});
  expect(await screen.findByText(t.lessons.confirmed)).toBeTruthy();
});

test('while its room is open the row leads with «ادخل الحلقة»; confirm waits in the sheet', async () => {
  // 16:20 in Riyadh: the 16:00 lesson is running.
  jest.setSystemTime(new Date('2026-10-01T13:20:00Z'));
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await action(t.common.more, 'يوسف أحمد');
  expect(screen.getByRole('button', { name: t.classroom.enter })).toBeTruthy();
  expect(screen.queryByRole('button', { name: `${t.today.confirm} — يوسف أحمد` })).toBeNull();
  await more('يوسف أحمد');
  expect(screen.getByRole('button', { name: `${t.today.confirm} — يوسف أحمد` })).toBeTruthy();
});

test('the row holds only its lead and ⋯: cancel and reschedule wait in the details sheet', async () => {
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await action(t.common.more, 'يوسف أحمد');
  for (const label of [t.today.cancel, t.lessons.rescheduleSubmit]) {
    expect(screen.queryByRole('button', { name: `${label} — يوسف أحمد` })).toBeNull();
  }
});

test('⋯ then «إلغاء» opens Today’s cancel form in the details sheet', async () => {
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await more('يوسف أحمد');
  expect(screen.getByText(t.lessons.sheet.about)).toBeTruthy();
  await fireEvent.press(await action(t.today.cancel, 'يوسف أحمد'));
  expect(screen.getByText(t.lessons.cancelBy)).toBeTruthy();
});

test('⋯ then «غيّر الموعد» opens the reschedule sheet', async () => {
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await more('يوسف أحمد');
  await fireEvent.press(await action(t.lessons.rescheduleSubmit, 'يوسف أحمد'));
  await waitFor(() =>
    expect(screen.getByRole('header', { name: t.lessons.rescheduleTitle })).toBeTruthy(),
  );
});

test('a held lesson has no confirm / cancel / reschedule, only «أرسل طلب الرأي»', async () => {
  await renderWithQuery(<DayScheduleScreen />, confirmingQueryClient());
  await screen.findByText('جودى خالد');
  for (const label of [t.today.confirm, t.today.cancel, t.lessons.rescheduleSubmit]) {
    expect(screen.queryByRole('button', { name: `${label} — جودى خالد` })).toBeNull();
  }
  await more('جودى خالد');
  expect(
    screen.getByRole('button', { name: t.mobile.feedback.sendFor.replace('{name}', 'جودى خالد') }),
  ).toBeTruthy();
});
