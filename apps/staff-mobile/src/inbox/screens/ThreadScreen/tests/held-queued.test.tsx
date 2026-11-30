import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { delivered, detail, failed, inbound, message, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { ticksLabel } from '@/inbox/shared/ticks.helpers';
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

beforeEach(() => {
  mockApiFetch.mockReset();
  mockApiSend.mockReset();
  jest.restoreAllMocks();
});

test('a held row asks from its own state: «أرسلتها بنفسي» records it, «أعدها» puts it back', async () => {
  const held = { ...failed, error_code: 'handed_off' };
  const manual = {
    ...failed,
    status: 'sent_manually' as const,
    sent_manually_at: failed.created_at,
  };
  mockApiSend.mockResolvedValue(manual);
  await open([inbound, held]);
  expect(screen.getByText(t.messages.handedOff)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.messages.retry })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.messages.markSentManually }));
  const manualPath = `/messages/${failed.id}/sent-manually`;
  expect(mockApiSend).toHaveBeenCalledWith('POST', manualPath);
  await fireEvent.press(screen.getByRole('button', { name: t.messages.undoHandOff }));
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/messages/${failed.id}/retry`);
});

test('queued with sending off: a tap on the clock offers sending by hand, no retry; a later one says when it goes', async () => {
  const parked = message({
    id: uid('q'),
    body: 'تأكيد الحجز',
    status: 'queued',
    click_to_chat: 'https://wa.me/966552147730',
  });
  const later = message({
    id: uid('l'),
    body: 'تذكير',
    status: 'queued',
    scheduled_for: '2099-01-01T10:00:00Z',
  });
  await open([inbound, parked, later]);
  expect(screen.queryByRole('button', { name: t.messages.clickToChat })).toBeNull();
  // Only the parked row's clock is a button (the later one has no wa.me link):
  // getBy finds exactly one.
  await fireEvent.press(screen.getByRole('button', { name: parkedClock }));
  const sheet = within(screen.getByTestId('failed-sheet'));
  expect(sheet.getByRole('button', { name: t.messages.clickToChat })).toBeTruthy();
  expect(sheet.queryByRole('button', { name: t.messages.retry })).toBeNull();
  expect(screen.getByText(new RegExp(t.messages.queuedFor.replace(' {time}', '')))).toBeTruthy();
});

test('a row the sender is sending right now (no wa.me from the API): no hand-send, no retry', async () => {
  const claimed = message({
    id: uid('c'),
    body: 'تذكير',
    status: 'queued',
    attempts: 1,
    error_code: 'sending',
    click_to_chat: null,
  });
  await open([inbound, claimed]);
  const ticks = screen.getByLabelText(ticksLabel(word.queued));
  expect(ticks.props.accessibilityRole).toBe('image');
  expect(screen.queryByRole('button', { name: t.messages.clickToChat })).toBeNull();
  expect(screen.queryByRole('button', { name: t.messages.retry })).toBeNull();
  expect(mockApiSend).not.toHaveBeenCalled();
});
