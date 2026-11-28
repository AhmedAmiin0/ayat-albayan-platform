import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { message, PHONE } from '@/inbox/shared/thread-fixtures';
import { type ThreadMode, ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { StickerFavourite } from './StickerFavourite';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const M1 = 'b1111111-1111-4111-8111-111111111111';
const payload = { type: 'sticker', sticker: { sha256: 'abc=' } };
const sticker = message({ id: M1, media_mime: 'image/webp', interactive_payload: payload });
const listOf = (favourites: object[]) => ({ favourites, recent: [] });

const show = (m = sticker, mode: ThreadMode = { kind: 'admin' }, onClose = jest.fn()) =>
  renderWithQuery(
    <ThreadModeProvider value={mode}>
      <StickerFavourite message={m} onClose={onClose} />
    </ThreadModeProvider>,
  );

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  mockApi.onWrite(() => undefined);
});

test('a sticker not yet saved: «أضف إلى المفضلة» saves it and closes the menu', async () => {
  mockApi.onRead(() => listOf([]));
  const onClose = jest.fn();
  await show(sticker, { kind: 'admin' }, onClose);
  await fireEvent.press(await screen.findByRole('button', { name: t.inbox.sticker.favourite }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: '/threads/stickers/favourites',
      body: { messageId: M1 },
    }),
  );
  expect(onClose).toHaveBeenCalled();
});

test('a saved sticker (same sha256): «أزل من المفضلة» drops it', async () => {
  mockApi.onRead(() => listOf([{ message_id: 'other', phone: PHONE, key: 'sha:abc=' }]));
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: t.inbox.sticker.unfavourite }));
  const path = `/threads/stickers/favourites/${M1}`;
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'DELETE', path: path, body: undefined }),
  );
});

test('nothing for a photo, nor in teacher mode', async () => {
  mockApi.onRead(() => listOf([]));
  await show(message({ id: 'p1', media_mime: 'image/jpeg' }));
  expect(screen.queryByRole('button', { name: t.inbox.sticker.favourite })).toBeNull();
  await show(sticker, { kind: 'teacher', teacherId: 't1' });
  expect(screen.queryByRole('button', { name: t.inbox.sticker.favourite })).toBeNull();
  expect(mockApi.reads()).toHaveLength(0);
});
