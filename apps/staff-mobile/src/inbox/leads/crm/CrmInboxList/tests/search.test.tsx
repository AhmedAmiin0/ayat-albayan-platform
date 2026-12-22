import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import type { UserRole } from '@ab/catalog';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { renderWithQuery } from '@/test/query';
import { CrmInboxList } from '@/inbox/leads/crm/CrmInboxList';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import { answerCrm, crmClient } from '@/inbox/leads/crm/testing/crm-test-kit';
import { thread } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { flat } from './list-setup';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const LABEL = t.inbox.searchPlaceholder;
const threadReads = () =>
  mockApi
    .reads()
    .map((r) => r.path)
    .filter((path) => path.startsWith('/threads?'));

const show = (role: UserRole = 'admin') => renderWithQuery(<CrmInboxList />, crmClient({ role }));

async function searchFor(words: string, label = LABEL) {
  const field = await screen.findByLabelText(label);
  await fireEvent.changeText(field, words);
  await fireEvent(field, 'submitEditing');
}

beforeEach(() => {
  mockApi.reset();
  jest.mocked(router.push).mockClear();
  crmScope.getState().clear();
  answerCrm(mockApi);
  mockApi.answer('GET', '/threads', { items: [thread], total: 1, page: 1, pageSize: 25 });
});

test('a search asks for the words over every chat, and a tap opens the one found', async () => {
  await show();
  await searchFor('هدى');
  await fireEvent.press(await screen.findByText('هدى سالم'));
  expect(threadReads()[0]).toContain(`search=${encodeURIComponent('هدى')}`);
  expect(router.push).toHaveBeenCalledWith('/inbox/thread/%2B966552147730');
});

test('an empty box keeps the tab’s own list and reads no thread', async () => {
  await show();
  expect(await screen.findByTestId('crm-filters')).toBeTruthy();
  expect(threadReads()).toEqual([]);
});

test('while searching the filters step aside; clearing the box brings them back', async () => {
  await show();
  await searchFor('هدى');
  await waitFor(() => expect(screen.queryByTestId('crm-filters')).toBeNull());
  await searchFor('');
  expect(await screen.findByTestId('crm-filters')).toBeTruthy();
  expect(screen.queryByText('هدى سالم')).toBeNull();
});

test('nothing found says so', async () => {
  mockApi.answer('GET', '/threads', { items: [], total: 0, page: 1, pageSize: 25 });
  await show();
  await searchFor('هد');
  expect(await screen.findByText(t.inbox.chatSearch.empty)).toBeTruthy();
});

test('a failed search offers a retry, never «no results»', async () => {
  mockApi.reset();
  answerCrm(mockApi);
  mockApi.onRead(() => Promise.reject(new ApiError(500)));
  await show();
  await searchFor('هد');
  expect(await screen.findByRole('button', { name: t.mobile.retry })).toBeTruthy();
  expect(screen.queryByText(t.inbox.chatSearch.empty)).toBeNull();
});

test('a failed message search says it failed, never «no results»', async () => {
  mockApi.answer('GET', '/threads', { items: [], total: 0, page: 1, pageSize: 25 });
  mockApi.onRead(() => Promise.reject(new ApiError(500)));
  await show();
  await searchFor('تسميع');
  expect(await screen.findByText(t.inbox.messageSearch.failed)).toBeTruthy();
  expect(screen.queryByText(t.inbox.chatSearch.empty)).toBeNull();
});

test.each<[string, string[] | undefined]>([
  ['crm-inbox', undefined],
  ['chats-list', ['inbox.read']],
])('%s: the search box is over the tabs, so they keep their place', async (frame, keys) => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales', keys }));
  const order = flat(await screen.findByTestId(frame));
  const filters = order.indexOf(screen.getByTestId('crm-filters'));
  expect(order.indexOf(screen.getByLabelText(LABEL))).toBeLessThan(filters);
});

test.each(['admin', 'sales'] as const)('%s starts a new chat from the list', async (role) => {
  await show(role);
  await fireEvent.press(await screen.findByRole('button', { name: t.inbox.newChat.title }));
  expect(screen.getByLabelText(t.inbox.newChat.phone)).toBeTruthy();
});

test('a teacher finds her chats by name, never sees a number and starts no chat', async () => {
  const ref = `t_${'p'.repeat(43)}`;
  const items = [{ ...thread, phone_e164: ref, display_name: 'أم يوسف' }];
  mockApi.answer('GET', '/threads', { items, total: 1, page: 1, pageSize: 25 });
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't-abrar' }}>
      <CrmInboxList />
    </ThreadModeProvider>,
    crmClient({ role: 'teacher' }),
  );
  await searchFor('يوسف', t.inbox.searchPlaceholderTeacher);
  await fireEvent.press(await screen.findByText('أم يوسف'));
  expect(router.push).toHaveBeenCalledWith(`/teacher/chats/${ref}`);
  expect(screen.queryByText(/\+966/)).toBeNull();
  expect(screen.queryByLabelText(LABEL)).toBeNull();
  expect(screen.queryByRole('button', { name: t.inbox.newChat.title })).toBeNull();
});

test('a preview is read only: no search and no new chat', async () => {
  crmScope.getState().setPreview('sales');
  await show();
  expect(await screen.findByTestId('crm-filters')).toBeTruthy();
  expect(screen.queryByLabelText(LABEL)).toBeNull();
  expect(screen.queryByRole('button', { name: t.inbox.newChat.title })).toBeNull();
});
