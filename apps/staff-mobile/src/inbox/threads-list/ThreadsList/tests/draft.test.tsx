import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t, palette } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { clearComposerDrafts } from '@/inbox/composer/draft-store';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { detail, inbound, thread } from '@/inbox/shared/thread-fixtures';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList/ThreadsList';
import { mockCall } from '@ab/testing/mock-call';

// Review 2026-10-29 #4 / C3: a half-written reply survives leaving the chat and shows on its row.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const OPEN = {
  ...thread,
  last_inbound_at: new Date(currentServerNow().getTime() - 5 * 60_000).toISOString(),
};
const NAME = thread.display_name ?? '';
const DRAFT = 'السعر الشهري للباقة';
const box = () => screen.getByLabelText(t.crm.inbox.composer.placeholder);
const row = () => within(screen.getByRole('button', { name: new RegExp(NAME) }));

beforeEach(() => {
  mockApi.reset('read');
  mockApi.answer('GET', '/chat-lists', []);
  mockApi.onRead(async ({ path: p }) =>
    p.startsWith('/threads?')
      ? { items: [OPEN], total: 1, page: 1, pageSize: 25 }
      : detail([inbound], { thread: OPEN }),
  );
});
afterEach(() => clearComposerDrafts());

async function typeAndLeave(text: string) {
  await renderWithQuery(<ThreadScreen />, createTestQueryClient());
  await screen.findByText(inbound.body ?? '');
  await fireEvent.changeText(box(), text);
  await screen.unmount();
}

test('the draft survives leaving the chat: the row reads «مسوّدة:» in the act colour, then the text', async () => {
  await typeAndLeave(`${DRAFT}\nهو`);
  await renderWithQuery(<ThreadsList />);
  await screen.findByText(NAME);
  const word = row().getByText(t.inbox.draft, { includeHiddenElements: true }); // the label reads it once
  expect(StyleSheet.flatten(word.props.style)).toMatchObject({ color: palette.light.act });
  expect(row().getByText(`${DRAFT} هو`)).toBeTruthy(); // one line
  expect(row().getByLabelText(`${t.inbox.draft} ${DRAFT} هو`)).toBeTruthy();
  expect(row().queryByText(`${t.inbox.you} ${thread.last_body ?? ''}`)).toBeNull();
});

test('back in the chat, the box holds the draft; sent or cleared, the row shows the last message again', async () => {
  await typeAndLeave(DRAFT);
  await renderWithQuery(<ThreadScreen />, createTestQueryClient());
  await screen.findByText(inbound.body ?? '');
  expect(box().props.value).toBe(DRAFT);
  await fireEvent.changeText(box(), '');
  await screen.unmount();
  await renderWithQuery(<ThreadsList />);
  await screen.findByText(NAME);
  expect(row().queryByText(t.inbox.draft)).toBeNull();
});

test('a sign-out (clearComposerDrafts) forgets it', async () => {
  await typeAndLeave(DRAFT);
  clearComposerDrafts();
  await renderWithQuery(<ThreadsList />);
  await screen.findByText(NAME);
  expect(row().queryByText(t.inbox.draft)).toBeNull();
});
