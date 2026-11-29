import { screen, within } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { thread } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList/ThreadsList';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.answer('GET', '/chat-lists', []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

// Three short rows, 8pt apart, then the chats.
beforeEach(() => mockApi.onRead(() => ({ items: [thread], total: 1, page: 1, pageSize: 25 })));

test('RTL: «المحادثات» as a one-line h2 header, a compact pill search, the blocks 8pt apart', async () => {
  expect(I18nManager.isRTL).toBe(true);
  await renderWithQuery(<ThreadsList />);
  await screen.findByText(thread.display_name ?? '');
  const title = screen.getByRole('header', { name: t.nav.chats });
  expect(title).toHaveStyle({ fontSize: 20 });
  expect(title.props.numberOfLines).toBe(1);
  expect(screen.getByLabelText(t.inbox.searchPlaceholder)).toHaveStyle({
    minHeight: 44,
    fontSize: 16,
  });
  expect(screen.getByTestId('chats-list')).toHaveStyle({ gap: 8 });
  expect(screen.getByRole('button', { name: t.inbox.newChat.title })).toBeTruthy();
});

test('a teacher: «الكل» · «غير مقروءة» only, no list chips, no «＋», no «محادثة جديدة»', async () => {
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't-abrar' }}>
      <ThreadsList />
    </ThreadModeProvider>,
  );
  await screen.findByText(thread.display_name ?? '');
  const row = within(screen.getByLabelText(t.inbox.filterRow));
  expect(row.getAllByRole('tab').length).toBe(2);
  expect(row.queryByRole('button', { name: t.inbox.lists.new })).toBeNull();
  expect(screen.queryByRole('button', { name: t.inbox.newChat.title })).toBeNull();
});
