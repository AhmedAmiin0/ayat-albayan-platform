import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { sentText, uid } from '@/inbox/shared/thread-fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { box, openChat, replyTo, strip } from './reply.testing';
import { asked, forwarded, minutesAgo } from './reply.data';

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

const open = (inboundAt = minutesAgo(5), teacher = false) =>
  openChat(mockApi, { inboundAt, teacher });

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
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
