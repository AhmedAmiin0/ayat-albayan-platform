import { currentServerNow } from '@ab/client-core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, message, sentText, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { setComposerText } from '@/inbox/composer/draft-store';
import { mockCall } from '@ab/testing/mock-call';

// The edit menu starts edit mode; send delivers a correction of that message.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const PATH = '/threads/%2B966552147730/text';
const minutesAgo = (n: number) => new Date(currentServerNow().getTime() - n * 60_000).toISOString();
const ME = { id: uid('u1'), role: 'sales', permissions: ['inbox.read', 'inbox.send'] };
const OWN_ID = uid('o1');
const own = message({
  id: OWN_ID,
  status: 'delivered',
  body: 'الحلقة غدًا الساعة 5',
  replyable: true,
  sent_by_id: uid('u1'),
  created_at: minutesAgo(9),
});
const box = () => screen.getByLabelText(t.crm.inbox.composer.placeholder);
const menuButton = async (name: string) => {
  await fireEvent(await screen.findByTestId(`bubble-${OWN_ID}`), 'longPress');
  await fireEvent.press(within(screen.getByTestId('message-menu')).getByRole('button', { name }));
};

async function editOwn() {
  const data = detail([own], { thread: { ...thread, last_inbound_at: minutesAgo(5) } });
  const answers: Record<string, unknown> = {
    '/auth/me': ME,
    '/messages/gate': { open: true, reason: null, queued: 0 },
  };
  mockApi.onRead(async ({ path }) => answers[path] ?? data);
  await renderWithQuery(<ThreadScreen />, createTestQueryClient({ meFromApi: true }));
  await act(async () => undefined);
  await menuButton(t.inbox.correction.action);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  setComposerText('+966552147730', '');
});

test('the box takes the old text under the edit bar and its note', async () => {
  await editOwn();
  expect(box().props.value).toBe(own.body);
  const strip = within(screen.getByTestId('edit-strip'));
  expect(strip.getByText(t.inbox.correction.bar)).toBeTruthy();
  expect(strip.getByText(t.inbox.correction.note)).toBeTruthy();
  expect(screen.queryByTestId('reply-strip')).toBeNull();
});

test('«أرسل» sends correctsId without a reply nor a prefix; its answer ends edit mode', async () => {
  mockApi.onWrite(() =>
    sentText({ id: uid('c1'), body: 'تصحيح: الحلقة بعد غد', corrects_id: OWN_ID }),
  );
  await editOwn();
  await fireEvent.changeText(box(), 'الحلقة بعد غد');
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.send }));
  await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
  const [method, path, body] = mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])[0] as [
    string,
    string,
    object,
  ];
  expect([method, path]).toEqual(['POST', PATH]);
  expect(body).toMatchObject({ text: 'الحلقة بعد غد', correctsId: OWN_ID });
  expect(body).not.toHaveProperty('replyToMessageId');
  await waitFor(() => expect(screen.queryByTestId('edit-strip')).toBeNull());
});

test('a refused correction keeps edit mode and says why', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(403, { code: 'not_your_message' })));
  await editOwn();
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.send }));
  expect(await screen.findByText(t.inbox.correction.errors.not_your_message)).toBeTruthy();
  expect(screen.getByTestId('edit-strip')).toBeTruthy();
  // The box gets the text back as typed: never the prefix the API adds.
  expect(box().props.value).toBe(own.body);
});

test('✕ ends edit mode and empties the box; «رد» replaces an edit', async () => {
  await editOwn();
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.correction.cancel }));
  expect(screen.queryByTestId('edit-strip')).toBeNull();
  expect(box().props.value).toBe('');
  await menuButton(t.inbox.correction.action);
  await menuButton(t.inbox.reply.action);
  expect(screen.queryByTestId('edit-strip')).toBeNull();
  expect(screen.getByTestId('reply-strip')).toBeTruthy();
});

test('only «تصحيح:» in the box: «أرسل» is off, nothing is sent (round 3 of #694)', async () => {
  await editOwn();
  await fireEvent.changeText(box(), 'تصحيح: ');
  const send = screen.getByRole('button', { name: t.inbox.composer.send });
  expect(send.props.accessibilityState?.disabled).toBe(true);
  await fireEvent.press(send);
  expect(mockApi.writes()).toHaveLength(0);
});
