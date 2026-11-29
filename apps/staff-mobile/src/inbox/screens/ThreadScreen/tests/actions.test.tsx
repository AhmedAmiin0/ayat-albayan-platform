import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { delivered, detail, failed, inbound } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
// The actions need messages.manage (the admin's): /auth/me grants it,
// every other GET is the thread.
const mockAdminMe = {
  role: 'admin',
  permissions: ['inbox.read', 'inbox.send', 'messages.read', 'messages.manage'],
};
const mockApi = mockCall();
mockApi.onRead(
  byPath((mockPath: string) =>
    mockPath === '/auth/me' ? Promise.resolve(mockAdminMe) : mockApiFetch(mockPath),
  ),
);
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const word = t.enums.messageStatus;
/** A queued row the API gave a wa.me link: its clock is a button that says what it offers. */
const parkedClock = `${word.queued} — ${t.messages.clickToChat}`;

async function open(rows = [inbound, delivered, failed]) {
  mockApiFetch.mockResolvedValue(detail(rows));
  await renderWithQuery(<ThreadScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText(inbound.body ?? '');
}

async function sheetOf(testID = 'ticks-failed') {
  await fireEvent.press(await screen.findByTestId(testID));
  return within(screen.getByTestId('failed-sheet'));
}

beforeEach(() => {
  mockApiFetch.mockReset();
  mockApiSend.mockReset();
  jest.restoreAllMocks();
});

test('a failed reminder: template name, «لم تُرسل», why in words, and no buttons in the bubble', async () => {
  await open();
  expect(
    screen.getByText(
      t.inbox.templateLine.replace('{name}', t.templates.names.lesson_reminder_plain),
    ),
  ).toBeTruthy();
  expect(screen.getByText(word.failed)).toBeTruthy();
  const why = t.messages.errorLine.replace('{reason}', t.messages.errors['131049']);
  expect(screen.queryByRole('button', { name: t.messages.retry })).toBeNull();
  expect(screen.queryByRole('button', { name: t.messages.clickToChat })).toBeNull();
  // The reason is a way into the same sheet, a wider target than the «!».
  await fireEvent.press(screen.getByRole('button', { name: why }));
  expect(
    within(screen.getByTestId('failed-sheet')).getByRole('button', { name: t.messages.retry }),
  ).toBeTruthy();
});

test('no «حاول مرة أخرى» where it cannot help (not on WhatsApp): the sheet offers sending it by hand', async () => {
  await open([inbound, { ...failed, error_code: '131026' }]);
  const sheet = await sheetOf();
  expect(
    sheet.getByText(t.messages.errorLine.replace('{reason}', t.messages.errors['131026'])),
  ).toBeTruthy();
  expect(sheet.queryByRole('button', { name: t.messages.retry })).toBeNull();
  expect(sheet.getByRole('button', { name: t.messages.clickToChat })).toBeTruthy();
});

test('«حاول مرة أخرى» puts it back in the queue and the row says so', async () => {
  const retried = { ...failed, status: 'queued' as const, error_code: null, attempts: 0 };
  mockApiSend.mockResolvedValue(retried);
  await open();
  mockApiFetch.mockResolvedValue(detail([inbound, delivered, retried]));
  await fireEvent.press((await sheetOf()).getByRole('button', { name: t.messages.retry }));
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/messages/${failed.id}/retry`);
  expect(await screen.findByRole('button', { name: parkedClock })).toBeTruthy();
  expect(screen.queryByText(word.failed)).toBeNull();
});

test('a refused retry says so in the chat’s notice and leaves the row as it was', async () => {
  mockApiSend.mockRejectedValue(new ApiError(409, { code: 'not_retryable' }));
  await open();
  await fireEvent.press((await sheetOf()).getByRole('button', { name: t.messages.retry }));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(screen.getByText(word.failed)).toBeTruthy();
});

test('«أرسلها بنفسك» tells the server first (it holds the row), then opens the API wa.me link', async () => {
  const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const row = { ...failed, id: 'd4444444-4444-4444-8444-444444444444' };
  const held = { ...row, error_code: 'handed_off' };
  mockApiSend.mockResolvedValue(held);
  await open([inbound, delivered, row]);
  mockApiFetch.mockResolvedValue(detail([inbound, delivered, held]));
  await fireEvent.press((await sheetOf()).getByRole('button', { name: t.messages.clickToChat }));
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/messages/${row.id}/hand-off`);
  await waitFor(() => expect(openUrl).toHaveBeenCalledWith(failed.click_to_chat));
  expect(mockApiSend.mock.invocationCallOrder[0]).toBeLessThan(
    openUrl.mock.invocationCallOrder[0] ?? 0,
  );
  expect(await screen.findByText(t.messages.handedOff)).toBeTruthy();
});

test('the sender claimed it meanwhile (409 not_manual): no WhatsApp, it says the message is going out', async () => {
  const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  openUrl.mockClear(); // Linking's mock keeps one spy across tests
  mockApiSend.mockRejectedValue(new ApiError(409, { code: 'not_manual' }));
  await open();
  await fireEvent.press((await sheetOf()).getByRole('button', { name: t.messages.clickToChat }));
  expect(await screen.findByText(t.messages.alreadySending)).toBeTruthy();
  expect(openUrl).not.toHaveBeenCalled();
});
