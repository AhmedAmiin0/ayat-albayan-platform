import { currentServerNow } from '@ab/client-core';
import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen } from '@testing-library/react-native';
import { pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { leftToRight } from '@/inbox/shared/physical-row.helpers';
import { detail, inbound, thread } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

// An English phone (LTR): the box on the left, the price tag and paperclip, the round button on the right.
jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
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

const ago = (minutes: number) =>
  new Date(currentServerNow().getTime() - minutes * 60_000).toISOString();
const gate = { open: true, reason: null, queued: 0 };
const c = en.inbox.composer;

async function show(lastInbound: string, permissions?: string[]) {
  const th = { ...thread, last_inbound_at: lastInbound, reply_line: 'chat' as const };
  mockApi.onRead(async ({ path: p }) =>
    p === '/messages/gate' ? gate : detail([inbound], { thread: th }),
  );
  const client = createTestQueryClient();
  if (permissions) client.setQueryData(pathKey('/auth/me'), { role: 'sales', permissions });
  await renderWithQuery(<ThreadScreen />, client);
  await screen.findByText(inbound.body ?? '');
}

const shown = (names: string[]) => names.filter((n) => n !== '?');

test('open window with pricing.read: [emoji] [text] [price tag] [paperclip] [round], left → right; nothing else', async () => {
  await show(ago(5));
  expect(leftToRight(screen.getByTestId('open-row'), false)).toEqual([
    'composer-pill',
    'round-action',
  ]);
  expect(shown(leftToRight(screen.getByTestId('composer-pill'), false))).toEqual([
    c.emoji,
    c.placeholder,
    'quote-button',
    c.attach,
  ]);
});

test('open window without pricing.read: [emoji] [text] [paperclip] [round]; no camera; typing shows «Send»', async () => {
  await show(ago(5), ['inbox.read', 'inbox.send']);
  await fireEvent.changeText(screen.getByLabelText(c.placeholder), 'Hello');
  expect(shown(leftToRight(screen.getByTestId('composer-pill'), false))).toEqual([
    c.emoji,
    c.placeholder,
    c.attach,
  ]);
  expect(screen.getByRole('button', { name: c.send })).toBeTruthy();
});

test('closed window: the note on its own line; under it the icons on the left, «Send template» on the right', async () => {
  await show(ago(3 * 24 * 60));
  const order = shown(leftToRight(screen.getByTestId('closed-row'), false));
  expect(order).toEqual([en.savedReplies.open, 'quote-button', c.sendTemplate]);
  expect(screen.queryByTestId('closed-note')).toBeNull(); // the reopen bar says why
  expect(screen.getByTestId('reopen-bar')).toBeTruthy();
});
