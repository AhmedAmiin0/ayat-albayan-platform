import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react-native';
import { useChannelLive } from '../../../use-channel-live';
import { RunningMeetingBar } from '../RunningMeetingBar';

const mockApi = mockCall();
jest.mock('../../../../lib/http/api', () => ({
  ...jest.requireActual('../../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockSocket: { status: (status: string) => void } = { status: () => undefined };
jest.mock('../../../../lib/http/supabase', () => {
  const channel = {
    on: () => channel,
    subscribe: (told: (status: string) => void) => {
      mockSocket.status = told;
      return channel;
    },
  };
  return { supabase: { channel: () => channel, removeChannel: async () => 'ok' } };
});
jest.mock('../../../../lib/presence/use-app-active', () => ({ useAppActive: () => true }));
let mockFocused = true;
jest.mock('../../../../ui/connecting/use-screen-focus/use-screen-focus', () => ({
  useScreenFocused: () => mockFocused,
}));

const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const refs = { audience: 'portal', studentId: STUDENT } as const;
const noop = () => undefined;
/** The bar beside its thread's socket; '' joins none, as a closed chat. */
function Chat({ channelId }: { channelId: string }) {
  useChannelLive(refs, { channelId, onLive: noop });
  return <RunningMeetingBar studentId={STUDENT} tz="Asia/Riyadh" onJoin={noop} />;
}
const draw = async (channelId = 'c1') => {
  const client = new QueryClient();
  const chat = () => (
    <QueryClientProvider client={client}>
      <Chat channelId={channelId} />
    </QueryClientProvider>
  );
  const view = await render(chat());
  return { again: async () => view.rerender(chat()), close: async () => view.unmount() };
};
const minutes = async (n: number) =>
  act(async () => jest.advanceTimersByTimeAsync(n * 60_000 + 1_000));
const readsAfter = async (n: number) => {
  const before = mockApi.reads().length;
  await minutes(n);
  return mockApi.reads().length - before;
};
const says = async (status: string) => act(async () => mockSocket.status(status));

beforeEach(() => {
  jest.useFakeTimers();
  mockApi.reset();
  mockFocused = true;
  mockApi.answer('GET', `/portal/students/${STUDENT}/meetings/running`, {
    ...{ running: null, next_opens_at: null },
    server_now: '2026-12-18T14:00:00.000Z',
  });
});
afterEach(() => jest.useRealTimers());

test('with no socket (a closed chat) the meeting is read each minute', async () => {
  const { close } = await draw('');
  expect(await readsAfter(3)).toBe(3);
  await close();
});

test('while the socket is joined there is no polling; it comes back when the socket drops', async () => {
  const { close } = await draw();
  await says('SUBSCRIBED');
  await minutes(0);
  expect(await readsAfter(5)).toBe(0);
  await says('CHANNEL_ERROR');
  expect(await readsAfter(2)).toBe(2);
  await close();
});

test('each join reads once: an event may have been missed while the socket was down', async () => {
  const { close } = await draw();
  await says('SUBSCRIBED');
  await minutes(0);
  await says('CHANNEL_ERROR');
  const before = mockApi.reads().length;
  await says('SUBSCRIBED');
  await says('SUBSCRIBED');
  await minutes(0);
  expect(mockApi.reads().length - before).toBe(1);
  await close();
});

test('nothing is read while another screen is over the chat', async () => {
  const { again, close } = await draw('');
  mockFocused = false;
  await again();
  expect(await readsAfter(5)).toBe(0);
  await close();
});

test('a second thread of the child that leaves does not count the first one out', async () => {
  const sheet = await draw('c2');
  await says('SUBSCRIBED');
  const chat = await draw('c1');
  await says('SUBSCRIBED');
  await minutes(0);
  await sheet.close();
  expect(await readsAfter(3)).toBe(0);
  await chat.close();
});
