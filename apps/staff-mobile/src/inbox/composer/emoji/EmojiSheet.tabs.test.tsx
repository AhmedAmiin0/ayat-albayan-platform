import { currentServerNow } from '@ab/client-core';
import { aMessageView } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { PHONE } from '@/inbox/shared/thread-fixtures';
import { EmojiSheet } from './EmojiSheet';
import { mockCall } from '@ab/testing/mock-call';

// The emoji panel's tabs as WhatsApp: Emoji | GIF | Stickers, staff only.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const M1 = 'b1111111-1111-4111-8111-111111111111';
const ITEM = { message_id: M1, phone: PHONE, key: 'sha:abc=' };
const FILE = {
  url: 'https://storage.test/s.webp',
  mime: 'image/webp',
  expires_at: new Date(currentServerNow().getTime() + 3_600_000).toISOString(),
};
const c = t.inbox.composer;

function serve(answers: Record<string, unknown>) {
  mockApi.onRead(async ({ path }) => {
    const hit = Object.keys(answers).find((p) => path.startsWith(p));
    return hit ? answers[hit] : FILE;
  });
}

const show = (media = true, onClose = jest.fn()) => {
  const panel = media ? { phone: PHONE, onError: jest.fn() } : undefined;
  return renderWithQuery(<EmojiSheet visible onPick={jest.fn()} onClose={onClose} media={panel} />);
};

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

test('a teacher (no media) gets the emoji alone, no tabs', async () => {
  await show(false);
  expect(screen.queryByRole('tab', { name: c.tabs.gif })).toBeNull();
  expect(screen.getByRole('button', { name: '🌹' })).toBeTruthy();
});

test('GIF without a GIPHY key: the tab says an admin must add it', async () => {
  serve({ '/threads/gifs': { configured: false, items: [] } });
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: c.tabs.gif }));
  expect(await screen.findByText(c.gifNoKey)).toBeTruthy();
});

test('a GIF tap sends it by its GIPHY id and closes the panel', async () => {
  const gif = {
    id: 'x9',
    title: 'thanks',
    preview: 'https://media.giphy.com/x9/200w.gif',
    width: 200,
    height: 150,
  };
  serve({ '/threads/gifs': { configured: true, items: [gif] } });
  mockApi.onWrite(() => aMessageView({ phone_e164: PHONE, media_mime: 'video/mp4' }));
  const onClose = jest.fn();
  await show(true, onClose);
  await fireEvent.press(screen.getByRole('tab', { name: c.tabs.gif }));
  await fireEvent.press(await screen.findByTestId('gif-x9'));
  await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
  expect(
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[1],
  ).toBe('/threads/%2B966552147730/gif');
  expect(
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2],
  ).toMatchObject({ gifId: 'x9' });
  expect(onClose).toHaveBeenCalled();
});

test('stickers: favourites then recent; a tap sends that sticker again', async () => {
  serve({ '/threads/stickers': { favourites: [ITEM], recent: [] } });
  mockApi.onWrite(() => aMessageView({ phone_e164: PHONE, media_mime: 'image/webp' }));
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: c.tabs.stickers }));
  expect(await screen.findByText(c.stickerFavourites)).toBeTruthy();
  expect(screen.queryByText(c.stickerRecent)).toBeNull();
  const cell = screen.getByTestId(`sticker-${M1}`);
  await waitFor(() => expect(cell.props.accessibilityState).toMatchObject({ disabled: false }));
  await fireEvent.press(cell);
  await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
  expect(
    mockApi
      .writes()
      .map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]
      ?.slice(1, 2),
  ).toEqual(['/threads/%2B966552147730/sticker']);
  expect(
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2],
  ).toMatchObject({ messageId: M1 });
});

test('no stickers yet: a short note', async () => {
  serve({ '/threads/stickers': { favourites: [], recent: [] } });
  await show();
  await fireEvent.press(screen.getByRole('tab', { name: c.tabs.stickers }));
  expect(await screen.findByText(c.stickersEmpty)).toBeTruthy();
});
