import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { Composer } from '@/inbox/composer/Composer';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { cachedThread, detail, PHONE, thread } from '@/inbox/shared/thread-fixtures';
import { mockCall } from '@ab/testing/mock-call';

// The paperclip's sheet: everything that left the bar, most used first.
const mockApi = mockCall();
mockApi.onRead(async ({ path: mockPath }) =>
  mockPath === '/messages/gate' ? { open: true, reason: null, queued: 0 } : [],
);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

const OPEN = {
  ...thread,
  last_inbound_at: new Date(currentServerNow().getTime() - 5 * 60_000).toISOString(),
};
const c = t.inbox.composer;

async function sheet() {
  const client = createTestQueryClient();
  client.setQueryData(threadKey(PHONE), cachedThread(detail([], { thread: OPEN })));
  await renderWithQuery(<Composer phone={PHONE} thread={OPEN} lessons={[]} />, client);
  await fireEvent.press(screen.getByRole('button', { name: c.attach }));
  return screen.getByTestId('attach-tiles');
}

const labels = (tiles: ReturnType<typeof screen.getByTestId>) =>
  within(tiles)
    .getAllByRole('button')
    .map((b) => b.props.accessibilityLabel as string);

test('six tiles in order: gallery, camera, document, template, quick replies, emoji; no «عرض سعر»', async () => {
  const tiles = await sheet();
  expect(labels(tiles)).toEqual([
    c.gallery,
    c.camera,
    c.document,
    c.modeTemplate,
    t.savedReplies.open,
    c.emoji,
  ]);
  expect(within(tiles).queryByRole('button', { name: t.inbox.quote.open })).toBeNull();
});

test('«قالب» closes the sheet and opens the template picker', async () => {
  const tiles = await sheet();
  await fireEvent.press(within(tiles).getByRole('button', { name: c.modeTemplate }));
  expect(screen.queryByTestId('attach-sheet')).toBeNull();
  expect(await screen.findByText(c.chooseTemplate)).toBeTruthy();
});

test('«الردود السريعة» closes the sheet and opens the saved replies', async () => {
  const tiles = await sheet();
  await fireEvent.press(within(tiles).getByRole('button', { name: t.savedReplies.open }));
  expect(screen.queryByTestId('attach-sheet')).toBeNull();
  expect(await screen.findByText(t.savedReplies.title)).toBeTruthy();
});

test('«الرموز التعبيرية» closes the sheet and opens the emoji sheet', async () => {
  const tiles = await sheet();
  await fireEvent.press(within(tiles).getByRole('button', { name: c.emoji }));
  expect(screen.queryByTestId('attach-sheet')).toBeNull();
  expect(screen.getByTestId('emoji-sheet')).toBeTruthy();
});

test('an even three-column grid on the kit sheet, every word on one line, no «إلغاء»', async () => {
  const tiles = await sheet();
  expect(within(screen.getByTestId('attach-sheet')).getByLabelText(c.attach)).toBeTruthy();
  expect(tiles.props.style).toMatchObject({
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  });
  within(tiles)
    .getAllByRole('button')
    .forEach((b) => expect(StyleSheet.flatten(b.props.style)).toMatchObject({ width: '33.333%' }));
  expect(within(tiles).getByText(c.tileShort.replies).props.numberOfLines).toBe(1);
  expect(within(tiles).getByText(c.tileShort.emoji).props.numberOfLines).toBe(1);
  expect(within(screen.getByTestId('attach-sheet')).queryByText(t.common.cancel)).toBeNull();
});

test('a drag down, the scrim or Android back (the native dismiss) closes the sheet', async () => {
  await sheet();
  await fireEvent(screen.getByTestId('attach-sheet'), 'dismiss');
  expect(screen.queryByTestId('attach-sheet')).toBeNull();
  await sheet();
  expect(screen.getByTestId('attach-sheet')).toBeTruthy();
});
