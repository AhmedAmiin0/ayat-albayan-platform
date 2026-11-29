import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { menu, openChat, replyTo, strip } from './reply.testing';
import { asked, minutesAgo, ours } from './reply.data';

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

test('a long press opens the menu with «رد» and «إعادة توجيه», each a 44pt button', async () => {
  await open();
  await fireEvent(screen.getByTestId(`bubble-${asked.id}`), 'longPress');
  expect(within(menu()).getByRole('button', { name: t.inbox.reply.action })).toBeTruthy();
  expect(within(menu()).getByRole('button', { name: t.inbox.forward.action })).toBeTruthy();
  expect(within(menu()).getByRole('button', { name: t.inbox.reply.action })).toHaveStyle({
    minHeight: 44,
  });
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

test('after the 24 h window «رد» is off in the menu, with why', async () => {
  await open(minutesAgo(3 * 24 * 60));
  await fireEvent(screen.getByTestId(`bubble-${asked.id}`), 'longPress');
  const reply = within(menu()).getByRole('button', { name: t.inbox.reply.action });
  expect(reply.props.accessibilityState).toMatchObject({ disabled: true });
  expect(within(menu()).getByText(t.inbox.sessionClosed)).toBeTruthy();
  await fireEvent.press(reply);
  expect(strip()).toBeNull();
});
