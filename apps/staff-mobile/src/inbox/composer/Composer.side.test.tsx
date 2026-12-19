import { currentServerNow } from '@ab/client-core';
import { screen, within } from '@testing-library/react-native';
import { t, pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { leftToRight } from '@/inbox/shared/physical-row.helpers';
import { detail, inbound, thread } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

// The composer on an Arabic phone (jest.setup: RTL): the text box on its own row, the tools row
// under it mirrored, emoji on the physical right and the round button on the physical left.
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

const box = () => screen.getByTestId('composer-box');

test('open window with pricing.read: the box on its own row; tools right → left: emoji, replies, paperclip, camera, price tag; the round button on the left', async () => {
  await show(ago(5));
  const [field, tools] = box().children;
  expect(tools).toBe(screen.getByTestId('composer-tools'));
  const inBox = within(screen.getByTestId('composer-box'));
  expect(inBox.getAllByLabelText(t.crm.inbox.composer.placeholder)).toHaveLength(1);
  expect(field).not.toBe(tools);
  expect(shown(leftToRight(screen.getByTestId('composer-tools'), true))).toEqual([
    t.inbox.composer.send,
    'quote-button',
    t.inbox.composer.camera,
    t.inbox.composer.attach,
    t.crm.inbox.composer.quickReplies,
    t.crm.inbox.composer.emojiStickers,
  ]);
});

test('open window without pricing.read: no price tag', async () => {
  await show(ago(5), ['inbox.read', 'inbox.send']);
  expect(shown(leftToRight(screen.getByTestId('composer-tools'), true))).toEqual([
    t.inbox.composer.send,
    t.inbox.composer.camera,
    t.inbox.composer.attach,
    t.crm.inbox.composer.quickReplies,
    t.crm.inbox.composer.emojiStickers,
  ]);
});

test('closed window: the note on its own line; under it «أرسل قالبًا» on the physical left, the icons on the right', async () => {
  await show(ago(3 * 24 * 60));
  const order = shown(leftToRight(screen.getByTestId('closed-row'), true));
  expect(order).toEqual([
    t.inbox.composer.sendTemplate,
    'quote-button',
    t.crm.inbox.composer.quickReplies,
  ]);
  expect(within(screen.getByTestId('closed-row')).queryByTestId('closed-note')).toBeNull();
  expect(screen.queryByTestId('closed-note')).toBeNull(); // the reopen bar says why
  expect(screen.getByTestId('reopen-bar')).toBeTruthy();
});
