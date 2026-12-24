import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { answered, uuidFor } from '@/today/testing/answered';
import { ApiError, t } from '@ab/mobile-kit';
import { lesson, muscat, pending } from './testing/fixtures';
import { openSheet, openToday, inSheet } from './testing/today-sheet';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
// The bell reads its own API (notifications/BellButton.test); here it would take the day's mocked answers.
jest.mock('@/notifications/BellButton', () => ({ BellButton: () => null }));
// Family requests read their own route and are tested separately.
jest.mock('@/today/requests/FamilyRequests', () => ({ FamilyRequests: () => null }));
// The sheet's chat button reads the profile routes (DetailsChat.test); here they answer [].
jest.mock('@/calendar/details/DetailsChat', () => ({ DetailsChat: () => null }));
// The greeting's first name reads /me/profile (TodayHeader.test); here it would take the day's mocked answers.
jest.mock('@ab/mobile-kit/lib/profile/my-profile', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/profile/my-profile'),
  useMyProfile: () => ({ data: undefined }),
}));

beforeEach(() => {
  mockApiFetch.mockReset();
  mockApiSend.mockReset();
  jest.useFakeTimers({ now: new Date('2026-10-01T13:20:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('a series cancel by the student sends the body, the lesson leaves Today, and it is said', async () => {
  mockApiFetch
    .mockResolvedValueOnce([pending, muscat].map(answered))
    .mockResolvedValue([muscat].map(answered));
  mockApiSend.mockResolvedValue([]);
  await openToday();
  await openSheet();
  await fireEvent.press(screen.getByRole('button', inSheet(t.today.cancel)));

  await fireEvent.press(screen.getByRole('radio', { name: t.lessons.scope.rule }));
  await fireEvent.press(screen.getByRole('radio', { name: t.lessons.by.student }));
  await fireEvent.changeText(screen.getByLabelText(t.lessons.reason), '  سفر  ');
  await fireEvent.press(screen.getByRole('button', { name: t.lessons.cancelSubmit }));

  expect(mockApiSend).toHaveBeenCalledWith('POST', `/lessons/${uuidFor('l-pending')}/cancel`, {
    scope: 'rule',
    by: 'student',
    reason: 'سفر',
  });
  expect(await screen.findByText(t.lessons.seriesCancelled)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  await waitFor(() => expect(screen.queryByText('يوسف أحمد')).toBeNull());
  expect(screen.getByText('جنى وليد')).toBeTruthy();
});

test('a refused cancel brings the lesson back with its error', async () => {
  mockApiFetch.mockResolvedValue([pending].map(answered));
  mockApiSend.mockRejectedValue(new ApiError(409, { code: 'invalid_transition' }));
  await openToday();
  await openSheet();
  await fireEvent.press(screen.getByRole('button', inSheet(t.today.cancel)));
  await fireEvent.press(screen.getByRole('radio', { name: t.lessons.by.admin }));
  await fireEvent.changeText(screen.getByLabelText(t.lessons.reason), 'ظرف طارئ');
  await fireEvent.press(screen.getByRole('button', { name: t.lessons.cancelSubmit }));

  expect((await screen.findAllByText(t.lessons.invalidTransition)).length).toBeGreaterThan(0);
  expect(screen.getAllByText('يوسف أحمد').length).toBeGreaterThan(0);
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/lessons/${uuidFor('l-pending')}/cancel`, {
    scope: 'one',
    by: 'admin',
    reason: 'ظرف طارئ',
  });
});

test('a lesson outside a series cannot cancel «كل اللي بعدها»', async () => {
  mockApiFetch.mockResolvedValue([lesson({ id: 'solo', rule_id: null })].map(answered));
  await openToday();
  await openSheet();
  await fireEvent.press(screen.getByRole('button', inSheet(t.today.cancel)));
  expect(screen.queryByLabelText(t.lessons.scopeLabel)).toBeNull();
  expect(screen.getByLabelText(t.lessons.cancelBy)).toBeTruthy();
});
