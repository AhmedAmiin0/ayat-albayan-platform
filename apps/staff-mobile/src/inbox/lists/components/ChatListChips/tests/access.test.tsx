import { screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { thread } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList';
import { answer, PAID, withLists, withoutLists } from '@/inbox/lists/lib/list-fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const NAME = thread.display_name ?? '';
const listCalls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .filter(([p]: [string]) => p === '/chat-lists');

beforeEach(() => mockApi.reset('read'));

function expectAllAndUnreadOnly(staff = 0) {
  const row = within(screen.getByLabelText(t.inbox.filterRow));
  expect(row.getAllByRole('tab')).toHaveLength(2 + staff);
  expect(row.getByRole('tab', { name: t.inbox.filterAll, selected: true })).toBeTruthy();
  expect(row.getByRole('tab', { name: t.inbox.filterUnread })).toBeTruthy();
}

test('without inbox.lists: the row is «الكل» · «غير مقروءة» only, no «＋», the lists never fetched', async () => {
  mockApi.onRead(byPath(answer({ me: withoutLists })));
  await renderWithQuery(<ThreadsList />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(NAME)).toBeTruthy();
  expectAllAndUnreadOnly(7);
  expect(screen.queryByRole('button', { name: t.inbox.lists.new })).toBeNull();
  expect(listCalls()).toHaveLength(0);
});

test('teacher mode is unchanged: no lists even for a role that holds inbox.lists', async () => {
  mockApi.onRead(byPath(answer({ me: withLists })));
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't-abrar' }}>
      <ThreadsList />
    </ThreadModeProvider>,
  );
  expect(await screen.findByText(NAME)).toBeTruthy();
  expectAllAndUnreadOnly();
  expect(screen.queryByRole('button', { name: t.inbox.lists.new })).toBeNull();
  expect(listCalls()).toHaveLength(0);
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/threads?page=1&pageSize=25' });
});

test('the assistant tree (/sales/inbox) gets the same row', async () => {
  mockApi.onRead(byPath(answer({ me: withLists })));
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <ThreadsList />
    </TreeBaseProvider>,
  );
  expect(await screen.findByRole('tab', { name: PAID.name })).toBeTruthy();
  expect(screen.getByLabelText(t.inbox.filterRow)).toBeTruthy();
});
