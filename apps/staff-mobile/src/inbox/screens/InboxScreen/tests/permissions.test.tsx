import { systemPermissionsOf } from '@ab/catalog';
import { screen } from '@testing-library/react-native';
import { t, pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { InboxScreen } from '@/inbox/screens/InboxScreen/InboxScreen';
import { mockCall } from '@ab/testing/mock-call';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';

let mockHeld: string[] = [];
const mockApi = mockCall();
const emptyPage = () => ({ items: [], total: 0, page: 1, pageSize: 25 });
// /chat-lists answers an array; a page object there throws in the chips after the test's assertion.
const mockReads: Record<string, () => unknown> = {
  '/auth/me': () => ({ role: 'admin', permissions: mockHeld }),
  '/chat-lists': () => [],
};
mockApi.onRead(async ({ path }) => (mockReads[path] ?? emptyPage)());
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  ...jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ push: jest.fn() }),
}));
beforeEach(() => {
  routeParams().params = {};
});

async function show(held: string[]) {
  mockHeld = held;
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: held });
  await renderWithQuery(<InboxScreen />, client);
}

test('leads.read without inbox.read: the leads list opens, no switcher', async () => {
  await show(['leads.read']);
  expect(await screen.findByRole('header', { name: t.leads.title })).toBeTruthy();
  expect(screen.queryByRole('tab', { name: t.nav.leads })).toBeNull();
});

test('inbox.read without leads.read: threads only, no switcher', async () => {
  await show(['inbox.read']);
  expect(await screen.findByRole('header', { name: t.nav.conversations })).toBeTruthy();
  expect(screen.queryByRole('tab', { name: t.nav.leads })).toBeNull();
});

test('both: the switcher is there', async () => {
  await show(['inbox.read', 'leads.read']);
  expect(await screen.findByRole('tab', { name: t.nav.leads })).toBeTruthy();
});

test('the salesperson («المبيعات», docs/16): the threads list (every chat, the API widens the scope), no leads switcher', async () => {
  await show(systemPermissionsOf('sales'));
  expect(await screen.findByRole('header', { name: t.nav.conversations })).toBeTruthy();
  expect(screen.queryByRole('tab', { name: t.nav.leads })).toBeNull();
});
