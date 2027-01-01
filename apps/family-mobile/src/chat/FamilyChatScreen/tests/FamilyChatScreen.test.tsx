import type { ChannelPage } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { FamilyChatScreen } from '@/chat';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.studentChannel;
const page: ChannelPage = {
  student_name: 'سارة',
  messages: [
    {
      ...{ id: 'm1', body: 'السلام عليكم', sender_role: 'teacher', sender_name: 'فاطمة' },
      ...{ mine: false, created_at: '2026-11-16T10:00:00.000Z', edited: false, deleted: false },
      ...{ kind: 'text', attachment: null, reply_to: null, read_by_all: false, client_id: null },
    },
  ],
  has_more: false,
  read_only: false,
  open: true,
  closed_reason: null,
  channel_id: '',
  participants: [],
  my_last_read_at: null,
};
const PRESENCE = { enabled: false, peers: [] };
const SERVER_NOW = '2026-11-16T10:00:00.000Z';
/** The other reads of the screen: presence off, no lesson running or ahead, the login. */
const OTHER: Record<string, unknown> = {
  '/portal/students/s1/channel/presence': PRESENCE,
  '/portal/students/s1/channel/running-lesson': { running: null, server_now: SERVER_NOW },
  '/portal/students/s1/channel/lesson-window': { next: null, server_now: SERVER_NOW },
  '/portal/me': { kind: 'guardian', students: [], renew_url: null },
};

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.onRead(async ({ path }) => OTHER[path] ?? page);
  mockApi.onWrite(() => ({}));
});

test("a guardian's chat: the child's thread on the portal routes, and a reply", async () => {
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
  expect(await screen.findByText('السلام عليكم')).toBeTruthy();
  expect(screen.getByText(`${c.portalTab} · سارة`)).toBeTruthy();
  expect(screen.getByTestId('channel-people')).toHaveTextContent(`فاطمة${c.namesJoin}${c.you}`);
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/portal/students/s1/channel/messages',
  });
  await fireEvent.changeText(screen.getByLabelText(c.messageLabel), 'جزاكم الله خيرًا');
  await fireEvent.press(screen.getByRole('button', { name: c.send }));
  const path = '/portal/students/s1/channel/messages';
  const body = expect.objectContaining({ body: 'جزاكم الله خيرًا', client_id: expect.any(String) });
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: path, body: body }),
  );
});

test('the kit’s lesson bar under the header: no lesson ahead, so the call is disabled', async () => {
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
  expect(await screen.findByText(t.lessonLive.call.noLesson)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.lessonLive.call.call })).toBeDisabled();
});

test('refused by the API (the chat off): the load error, no composer', async () => {
  mockApi.onRead(() => Promise.reject(new Error('403')));
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
  expect(await screen.findByText(c.loadFailed)).toBeTruthy();
  expect(screen.queryByLabelText(c.messageLabel)).toBeNull();
});

test("the phone's media: attach and the microphone, a picked PDF goes up on the portal route", async () => {
  const slot = {
    bucket: 'channel-media',
    path: 'ch/1.pdf',
    token: 'tk',
    signed_url: 'https://x/u',
  };
  mockApi.onWrite(async ({ method: _m, path }) => (path.endsWith('/upload-url') ? slot : {}));
  const copy = { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(3) };
  globalThis.fetch = jest.fn(async () => copy) as unknown as typeof fetch;
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [
      {
        name: 'خطة.pdf',
        uri: 'file:///a.pdf',
        mimeType: 'application/pdf',
        lastModified: 0,
      },
    ],
  });
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
  expect(await screen.findByText('السلام عليكم')).toBeTruthy();
  expect(screen.getByLabelText(c.media.record)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(c.media.attach));
  await fireEvent.press(await screen.findByText(c.media.document));
  const fields = { mime: 'application/pdf', size: 3, name: 'خطة.pdf' };
  const upload = '/portal/students/s1/channel/attachments/upload-url';
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: upload, body: fields }),
  );
});

test('a saved photo in the chat’s media opens in the app’s viewer', async () => {
  const photo = {
    ...{ id: 'p1', source: 'message', tab: 'photos', title: 'صفحة.jpg', url: 'https://s/p1' },
    ...{ mime: 'image/jpeg', size_bytes: 9, duration_ms: null, lesson_id: null },
    created_at: SERVER_NOW,
  };
  const media = { groups: [{ key: 'l:none', day: null, lesson: null, items: [photo] }] };
  mockApi.onRead(async ({ path }) =>
    path.includes('/channel/media')
      ? { ...media, next_before: null, server_now: SERVER_NOW }
      : (OTHER[path] ?? page),
  );
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
  await fireEvent.press(await screen.findByTestId('channel-media'));
  await fireEvent.press(await screen.findByRole('link', { name: 'صفحة.jpg' }));
  expect(screen.getByTestId('photo-viewer')).toBeTruthy();
});
