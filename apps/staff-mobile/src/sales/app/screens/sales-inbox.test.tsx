import { fireEvent, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { InboxScreen } from '@/inbox/screens/InboxScreen';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';

const mockApi = mockCall();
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

// Even a salesperson granted leads.read gets no leads list in the sales tree (its rows are admin routes).
const ME = {
  role: 'sales',
  permissions: ['inbox.read', 'inbox.send', 'messages.read', 'leads.read', 'self.sales'],
};

// A family on file whose running package owes money: the payload's flag, as an admin's list carries it.
const owing = {
  ...thread,
  phone_e164: '+966552147731',
  display_name: 'أم إيمان',
  guardian_id: uid('g1'),
  lead_status: null,
  unpaid: true,
};
const rowOf = (name: string) => within(screen.getByRole('button', { name: new RegExp(name) }));

async function open(base: '' | '/sales') {
  const threads = { items: [thread, owing], total: 2, page: 1, pageSize: 25 };
  mockApi.onRead(async ({ path: p }) =>
    p === '/auth/me' ? ME : p.startsWith('/threads') ? threads : { items: [], total: 0 },
  );
  await renderWithQuery(
    <TreeBaseProvider value={base}>
      <InboxScreen />
    </TreeBaseProvider>,
    createTestQueryClient({ meFromApi: true }),
  );
  await screen.findByText(thread.display_name ?? '');
}

beforeEach(() => jest.clearAllMocks());

test('sales tree: no leads switcher; rows carry no tags, never «غير مدفوع»; a row opens /sales/inbox/thread', async () => {
  await open('/sales');
  expect(screen.queryByRole('tab', { name: t.nav.leads })).toBeNull();
  const lead = rowOf(thread.display_name ?? '');
  expect(lead.queryByText(t.enums.leadStatus.new)).toBeNull();
  expect(lead.queryByText(t.enums.leadSource.facebook_ad)).toBeNull();
  expect(rowOf('أم إيمان').queryByText(t.inbox.kind.guardian)).toBeNull();
  expect(screen.queryByText(t.enums.subscriptionStatus.unpaid)).toBeNull();
  await fireEvent.press(screen.getByText(thread.display_name ?? ''));
  expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/sales\/inbox\/thread\//));
});

test('admin tree (a double-role admin): the leads switcher stays, the rows carry no tags', async () => {
  await open('');
  expect(await screen.findByRole('tab', { name: t.nav.leads })).toBeTruthy();
  expect(rowOf(thread.display_name ?? '').queryByText(t.enums.leadStatus.new)).toBeNull();
  expect(rowOf('أم إيمان').queryByText(t.enums.subscriptionStatus.unpaid)).toBeNull();
});
