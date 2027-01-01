import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, inbound, sentText, thread, uid } from '@/inbox/shared/thread-fixtures';
import { clearHeldSends } from '@/inbox/thread/send/pinned-send';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

// docs/44 BUG7 on the chat screen: a send with no answer keeps its bubble «unconfirmed», says so
// under the box with the text back in it, and the retry of an EDITED text reuses the same id.
// A retry answered with the FIRST message brings the edit back with a note (M1).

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

const minutesAgo = (n: number) => new Date(currentServerNow().getTime() - n * 60_000).toISOString();
const openThread = detail([inbound], { thread: { ...thread, last_inbound_at: minutesAgo(5) } });
const gate = { open: true, reason: null, queued: 0 };
const box = () => screen.getByLabelText(t.crm.inbox.composer.placeholder);
const send = () => fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.send }));
const ids = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .map((c) => (c[2] as { clientRequestId: string }).clientRequestId);
const first = sentText({
  replayed: true,
  id: uid('srv'),
  body: 'تمام',
  status: 'sent',
  created_at: currentServerNow().toISOString(),
});

async function timedOut() {
  mockApi.onRead(async ({ path }) => (path === '/messages/gate' ? gate : openThread));
  mockApi.onWrite(() => Promise.reject(new TypeError('Network request failed')));
  await renderWithQuery(<ThreadScreen />, createTestQueryClient());
  await screen.findByText(inbound.body ?? '');
  await fireEvent.changeText(box(), 'تمام');
  await send();
  expect(await screen.findByText(t.inbox.error.send_unconfirmed)).toBeTruthy();
  expect(screen.getByText(t.messages.sendUnconfirmed)).toBeTruthy();
  expect(box().props.value).toBe('تمام');
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  clearHeldSends();
});

test('no answer: «unconfirmed» bubble, the text back, an edited retry is the same send', async () => {
  await timedOut();
  mockApi.onWrite(() => sentText({ id: uid('srv2'), body: 'تمام، شكرًا', status: 'sent' }));
  await fireEvent.changeText(box(), 'تمام، شكرًا');
  await send();
  await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
  expect(ids()[1]).toBe(ids()[0]);
  await waitFor(() => expect(screen.queryByText(t.messages.sendUnconfirmed)).toBeNull());
});

test('a retry answered with the first message: the edit comes back with a note, then a new id', async () => {
  await timedOut();
  mockApi.onWrite(() => first);
  await fireEvent.changeText(box(), 'تمام، شكرًا');
  await send();
  expect(await screen.findByText(t.inbox.error.send_replayed)).toBeTruthy();
  expect(box().props.value).toBe('تمام، شكرًا');
  await send();
  await waitFor(() => expect(mockApi.writes()).toHaveLength(3));
  expect(ids()[1]).toBe(ids()[0]);
  expect(ids()[2]).not.toBe(ids()[0]);
});
