import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmInboxList } from '@/inbox/leads/crm/CrmInboxList';
import { answerCrm, crmClient, crmRequests } from '@/inbox/leads/crm/testing/crm-test-kit';
import { listPaths, queryOf } from './list-setup';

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

const T = t.crm.inbox.tabs;
const lastTab = () => queryOf(listPaths(crmRequests(mockApi).map((r) => r.path)).at(-1) ?? '').tab;

beforeEach(() => {
  mockApi.reset();
  answerCrm(mockApi);
});

test('admin: «الكل», «غير مسندة», «محادثاتي»; each tab asks its own key', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await waitFor(() => expect(lastTab()).toBe('all'));
  expect(screen.getByRole('tab', { name: T.unassigned })).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: T.mine }));
  await waitFor(() => expect(lastTab()).toBe('mine'));
  await fireEvent.press(screen.getByRole('tab', { name: T.unassigned }));
  await waitFor(() => expect(lastTab()).toBe('unassigned'));
});

test('the tabs sit side by side, with no slack spread between them', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  const strip = await screen.findByLabelText(t.crm.inbox.screen.listLabel);
  expect(strip.props.contentContainerStyle).not.toHaveProperty('justifyContent');
});

test('sales without inbox.read_all: today’s list stays the default, no crm list asked', async () => {
  const keys = ['inbox.read', 'inbox.claim'];
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales', keys }));
  expect(await screen.findByTestId('chats-list')).toBeTruthy();
  expect(screen.getByRole('tab', { name: T.unassigned })).toBeTruthy();
  expect(listPaths(crmRequests(mockApi).map((r) => r.path))).toEqual([]);
  await fireEvent.press(screen.getByRole('tab', { name: T.unassigned }));
  await waitFor(() => expect(lastTab()).toBe('unassigned'));
});

test('sales without inbox.claim: no «غير مسندة» tab', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales', keys: ['inbox.read'] }));
  await screen.findByTestId('chats-list');
  expect(screen.queryByRole('tab', { name: T.unassigned })).toBeNull();
  expect(screen.getByRole('tab', { name: T.mine })).toBeTruthy();
});

test('sales with inbox.read_all: «محادثاتي» first, then «غير مسندة» and «الكل»', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales' }));
  await waitFor(() => expect(lastTab()).toBe('mine'));
  expect(screen.queryByTestId('chats-list')).toBeNull();
  await fireEvent.press(screen.getByRole('tab', { name: T.all }));
  await waitFor(() => expect(lastTab()).toBe('all'));
});

test('teacher: «محادثات طلابي» only, asked as her students tab; no team strip', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'teacher' }));
  await waitFor(() => expect(lastTab()).toBe('students'));
  for (const name of [T.all, T.mine, T.unassigned]) {
    expect(screen.queryByRole('tab', { name })).toBeNull();
  }
  expect(screen.getByRole('tab', { name: T.students })).toBeTruthy();
  expect(screen.queryByTestId('team-now')).toBeNull();
  expect(crmRequests(mockApi).some((r) => r.path.startsWith('/crm/inbox/team'))).toBe(false);
});

test('channel chips in the filter sheet: «واتساب» filters, the others locked «غير متصل»', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await waitFor(() => expect(lastTab()).toBe('all'));
  const C = t.crm.inbox.channel;
  await fireEvent.press(screen.getByTestId('crm-filter-button'));
  await fireEvent.press(screen.getByRole('tab', { name: C.whatsapp }));
  await waitFor(() =>
    expect(queryOf(listPaths(crmRequests(mockApi).map((r) => r.path)).at(-1) ?? '').channel).toBe(
      'whatsapp',
    ),
  );
  const locked = screen.getByRole('tab', { name: `${C.instagram} · ${C.offline}` });
  expect(locked.props.accessibilityState).toMatchObject({ disabled: true });
  expect(screen.getByRole('tab', { name: `${C.messenger} · ${C.offline}` })).toBeTruthy();
});
