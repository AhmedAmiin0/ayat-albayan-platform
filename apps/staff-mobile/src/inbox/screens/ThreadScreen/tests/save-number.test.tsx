import { systemPermissionsOf } from '@ab/catalog';
import type { SaveNumberAnswer, ThreadView } from '@ab/shared';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { delivered, detail, PHONE, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { saved, unsaved } from './unsaved.data';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730', ref: '+966552147730' }),
}));
let mockStored = { rows: [] as unknown[], threads: new Map<string, unknown>() };
jest.mock('@/inbox/thread/local/use-stored', () => ({
  useStoredChat: () => mockStored.rows,
  useStoredThreads: () => mockStored.threads,
  useStoreReads: () => undefined,
}));

const S = t.inbox.saveNumber;
const OURS = delivered.body ?? '';
const LEAD = `/threads/${encodeURIComponent(PHONE)}/lead`;
const offer = () => screen.queryByRole('button', { name: S.action });
const isChat = (path: string) => /^\/threads\/[^/]+(\?|$)/.test(path);

/** The chat's reads answer `row()` as it is then; every other read of the screen answers {}. */
const serve = (row: () => ThreadView | Promise<ThreadView>) =>
  mockApi.onRead(async ({ path }) =>
    isChat(path) ? detail([delivered], { thread: await row() }) : {},
  );

function open(role: 'admin' | 'sales') {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role, permissions: systemPermissionsOf(role) });
  return renderWithQuery(<ThreadScreen />, client);
}

beforeEach(() => {
  mockApi.reset();
  mockStored = { rows: [], threads: new Map() };
});

test.each(['admin', 'sales'] as const)(
  '%s saves the number: busy until the answer, then the button goes and the notice stays',
  async (role) => {
    let answer: (given: SaveNumberAnswer) => void = () => undefined;
    let row: ThreadView = unsaved;
    serve(() => row);
    mockApi.onWrite(({ path }) =>
      path === LEAD ? new Promise((resolve) => (answer = resolve)) : undefined,
    );
    await open(role);
    await fireEvent.press(await screen.findByRole('button', { name: S.action }));
    expect(await screen.findByRole('button', { name: t.common.saving })).toBeDisabled();
    row = saved;
    await act(async () => answer({ lead_id: uid('a1'), created: true }));
    expect(await screen.findByText(S.done)).toBeTruthy();
    expect(screen.queryByText(t.common.saving)).toBeNull();
    expect(offer()).toBeNull();
    // Read again: the header says who it is now, and the words are still there.
    expect((await screen.findAllByText(t.inbox.kind.lead)).length).toBeGreaterThan(0);
    expect(screen.getByText(S.done)).toBeTruthy();
  },
);

test('the teacher tree never offers it, even when the answer names nobody', async () => {
  serve(() => unsaved);
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: uid('t1') }}>
      <ThreadScreen />
    </ThreadModeProvider>,
  );
  expect(await screen.findByText(OURS)).toBeTruthy();
  expect(offer()).toBeNull();
});

test('a chat the phone kept offers nothing before the server answers: it may be saved by now', async () => {
  mockStored = { rows: [delivered], threads: new Map([[PHONE, unsaved]]) };
  serve(() => new Promise(() => undefined));
  await open('admin');
  expect(await screen.findByText(OURS)).toBeTruthy();
  expect(offer()).toBeNull();
});
