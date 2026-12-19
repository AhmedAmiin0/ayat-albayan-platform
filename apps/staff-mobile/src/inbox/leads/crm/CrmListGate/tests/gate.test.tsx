import { screen } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmListGate } from '@/inbox/leads/crm/CrmListGate';
import { answerCrm, crmClient, crmRequests } from '@/inbox/leads/crm/testing/crm-test-kit';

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

beforeEach(() => {
  mockApi.reset();
  answerCrm(mockApi);
});

test.each(['admin', 'sales', 'teacher'] as const)(
  'switch off (%s): today’s chats list, and not one crm request',
  async (role) => {
    await renderWithQuery(<CrmListGate />, crmClient({ on: false, role }));
    expect(await screen.findByTestId('chats-list')).toBeTruthy();
    expect(screen.queryByTestId('crm-filters')).toBeNull();
    expect(crmRequests(mockApi)).toEqual([]);
  },
);

test('switch on: the gated list, its first page asked once', async () => {
  await renderWithQuery(<CrmListGate />, crmClient({ role: 'admin' }));
  expect(await screen.findByTestId('crm-inbox')).toBeTruthy();
  const lists = crmRequests(mockApi).filter((r) => r.path.includes('/crm/inbox/conversations?'));
  expect(lists).toHaveLength(1);
});

test('switch on, a role without inbox.read: today’s list, no crm request', async () => {
  await renderWithQuery(<CrmListGate />, crmClient({ role: 'sales', keys: [] }));
  expect(await screen.findByTestId('chats-list')).toBeTruthy();
  expect(crmRequests(mockApi)).toEqual([]);
});
