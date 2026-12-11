import { currentServerNow } from '@ab/client-core';
import { screen, within } from '@testing-library/react-native';
import { t, pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { leftToRight } from '@/inbox/shared/physical-row.helpers';
import { detail, inbound, thread } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

// The typing bar on an Arabic phone (jest.setup: RTL): the row is mirrored, the round button on the
// physical left, the box on the right. Only the price tag and the paperclip stay in it.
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

test('open window with pricing.read: [round] [paperclip] [price tag] [text] [emoji], left → right; nothing else', async () => {
  await show(ago(5));
  expect(leftToRight(screen.getByTestId('open-row'), true)).toEqual([
    'round-action',
    'composer-pill',
  ]);
  expect(shown(leftToRight(screen.getByTestId('composer-pill'), true))).toEqual([
    t.inbox.composer.attach,
    'quote-button',
    t.inbox.composer.placeholder,
    t.inbox.composer.emoji,
  ]);
});

test('open window without pricing.read: [round] [paperclip] [text] [emoji]', async () => {
  await show(ago(5), ['inbox.read', 'inbox.send']);
  expect(shown(leftToRight(screen.getByTestId('composer-pill'), true))).toEqual([
    t.inbox.composer.attach,
    t.inbox.composer.placeholder,
    t.inbox.composer.emoji,
  ]);
});

test('closed window: the note on its own line; under it «أرسل قالبًا» on the physical left, the icons on the right', async () => {
  await show(ago(3 * 24 * 60));
  const order = shown(leftToRight(screen.getByTestId('closed-row'), true));
  expect(order).toEqual([t.inbox.composer.sendTemplate, 'quote-button', t.savedReplies.open]);
  expect(within(screen.getByTestId('closed-row')).queryByTestId('closed-note')).toBeNull();
  expect(screen.queryByTestId('closed-note')).toBeNull(); // the reopen bar says why
  expect(screen.getByTestId('reopen-bar')).toBeTruthy();
});
