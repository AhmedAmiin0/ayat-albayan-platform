import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, message, sentText, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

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

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();
const asked = message({
  id: uid('m1'),
  direction: 'inbound',
  status: 'delivered',
  body: 'السلام عليكم\nأريد تسجيل ابنتي',
  replyable: true,
  forwardable: true,
  created_at: minutesAgo(10),
});
const ours = message({
  id: uid('m2'),
  body: 'أهلًا وسهلًا',
  status: 'sent',
  replyable: true,
  created_at: minutesAgo(8),
});
const forwarded = message({
  id: uid('m3'),
  body: 'رابط الحلقة',
  status: 'sent',
  forwarded: true,
  created_at: minutesAgo(6),
});

async function open(inboundAt = minutesAgo(5), teacher = false) {
  const data = detail([asked, ours, forwarded], {
    thread: { ...thread, last_inbound_at: inboundAt },
  });
  mockApi.onRead(async ({ path }) =>
    path === '/messages/gate' ? { open: true, reason: null, queued: 0 } : data,
  );
  const screenUi = teacher ? (
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't1' }}>
      <ThreadScreen />
    </ThreadModeProvider>
  ) : (
    <ThreadScreen />
  );
  await renderWithQuery(screenUi, createTestQueryClient());
  await screen.findByText(asked.body ?? '');
}
const menu = () => screen.getByTestId('message-menu');
const strip = () => screen.queryByTestId('reply-strip');
const box = () => screen.getByLabelText(t.inbox.composer.placeholder);

async function replyTo(id: string) {
  await fireEvent(screen.getByTestId(`bubble-${id}`), 'longPress');
  await fireEvent.press(within(menu()).getByRole('button', { name: t.inbox.reply.action }));
}

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

test('a long press opens the menu with «رد» and «إعادة توجيه», each a 44pt button', async () => {
  await open();
  await fireEvent(screen.getByTestId(`bubble-${asked.id}`), 'longPress');
  expect(within(menu()).getByRole('button', { name: t.inbox.reply.action })).toBeTruthy();
  expect(within(menu()).getByRole('button', { name: t.inbox.forward.action })).toBeTruthy();
  expect(within(menu()).getByRole('button', { name: t.inbox.reply.action })).toHaveStyle({ minHeight: 44 });
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  expect(screen.queryByTestId('message-menu')).toBeNull();
});

test('a bubble with actions tells the screen reader how to reach them', async () => {
  await open();
  const text = screen.getByText(asked.body ?? '');
  expect(text.props.accessibilityHint).toBe(t.inbox.reply.swipeHint);
  expect(text.props.accessibilityActions.map((a: { name: string }) => a.name)).toEqual([
    'reply',
    'forward',
    'longpress',
  ]);
});

test('«رد» shows one strip: the chat name and only the first line; ✕ cancels it', async () => {
  await open();
  await replyTo(asked.id);
  // The sender and the line are two texts in one row (each on the side of its own language).
  expect(within(strip() ?? menu()).getByText('هدى سالم ·')).toBeTruthy();
  expect(within(strip() ?? menu()).getByText('السلام عليكم')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.reply.cancel }));
  expect(strip()).toBeNull();
});

test('answering our own message names its sender, else «أنت»', async () => {
  await open();
  await replyTo(ours.id);
  expect(within(strip() ?? menu()).getByText(`${t.inbox.reply.you} ·`)).toBeTruthy();
  expect(within(strip() ?? menu()).getByText('أهلًا وسهلًا')).toBeTruthy();
});

test('the text goes with replyToMessageId; its row shows the quote at once; success clears the strip', async () => {
  let answer: (row: unknown) => void = () => undefined;
  mockApi.onWrite(() => new Promise((resolve) => (answer = resolve)));
  await open();
  await replyTo(asked.id);
  await fireEvent.changeText(box(), 'أهلًا بك');
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.send }));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/threads/%2B966552147730/text',
    body: {
      text: 'أهلًا بك',
      clientRequestId: expect.any(String),
      replyToMessageId: asked.id,
    },
  });
  expect(await screen.findByTestId(`quote-${asked.id}`)).toBeTruthy();
  expect(strip()).toBeTruthy();
  answer(sentText({ id: uid('srv'), body: 'أهلًا بك', status: 'sent' }));
  await waitFor(() => expect(strip()).toBeNull());
});

test('a refused answer keeps the strip (and the text) for another try', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(400, { code: 'reply_not_in_thread' })));
  await open();
  await replyTo(asked.id);
  await fireEvent.changeText(box(), 'أهلًا بك');
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.send }));
  expect(await screen.findByText(t.inbox.error.reply_not_in_thread)).toBeTruthy();
  expect(strip()).toBeTruthy();
  expect(box().props.value).toBe('أهلًا بك');
});

test('after the 24 h window «رد» is off in the menu, with why', async () => {
  await open(minutesAgo(3 * 24 * 60));
  await fireEvent(screen.getByTestId(`bubble-${asked.id}`), 'longPress');
  const reply = within(menu()).getByRole('button', { name: t.inbox.reply.action });
  expect(reply.props.accessibilityState).toMatchObject({ disabled: true });
  expect(within(menu()).getByText(t.inbox.sessionClosed)).toBeTruthy();
  await fireEvent.press(reply);
  expect(strip()).toBeNull();
});

test('a forwarded message says so on top of its bubble', async () => {
  await open();
  const bubble = (row: { id: string }) => within(screen.getByTestId(`bubble-${row.id}`));
  expect(bubble(forwarded).getByText(t.inbox.forward.forwarded)).toBeTruthy();
  expect(bubble(asked).queryByText(t.inbox.forward.forwarded)).toBeNull();
});

test("a teacher's chat has no menu: the actions are the admin's and sales'", async () => {
  await open(minutesAgo(5), true);
  await fireEvent(screen.getByTestId(`bubble-${asked.id}`), 'longPress');
  expect(screen.queryByTestId('message-menu')).toBeNull();
  expect(screen.getByText(asked.body ?? '').props.accessibilityHint).toBeUndefined();
});
