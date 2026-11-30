import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { detail, inbound } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { t, pathKey } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { AllStudentsScreen } from '@/sales/sales/screens/AllStudentsScreen';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';

// The two ways in: the sales chat header (the number filled in) and the students tab header.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: {
    back: jest.fn(),
    canGoBack: () => true,
    replace: jest.fn(),
    push: (h: unknown) => mockPush(h),
  },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const BASE = ['inbox.read', 'inbox.send', 'messages.read', 'self.sales', 'self.sales_academy'];
const action = () => screen.queryByRole('button', { name: t.registrationCheck.action });

function asSales(permissions: string[]) {
  const me = { role: 'sales', permissions };
  const body = detail([inbound]);
  const lists = (p: string) => (p.startsWith('/threads') ? body : { items: [], total: 0 });
  mockApi.onRead(async ({ path: p }) => (p === '/auth/me' ? me : lists(p)));
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), me);
  return client;
}

beforeEach(() => jest.clearAllMocks());

test('the sales chat header opens the check for this number, in the sales tree', async () => {
  const client = asSales([...BASE, 'students.check_registration']);
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <ThreadScreen />
    </TreeBaseProvider>,
    client,
  );
  await screen.findByText(inbound.body ?? '');
  // An item of the header's overflow menu.
  await fireEvent.press(await screen.findByRole('button', { name: t.inbox.chatMenu }));
  await fireEvent.press(await screen.findByRole('button', { name: t.registrationCheck.action }));
  await waitFor(() =>
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/sales/inbox/registration-check',
      params: { phone: '+966552147730' },
    }),
  );
});

test('the «الطلاب» tab header opens it too', async () => {
  const client = asSales([...BASE, 'students.check_registration']);
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <AllStudentsScreen asTab />
    </TreeBaseProvider>,
    client,
  );
  await fireEvent.press(await screen.findByRole('button', { name: t.registrationCheck.action }));
  expect(mockPush).toHaveBeenCalledWith('/sales/students/registration-check');
});

test('hidden without students.check_registration, in both headers', async () => {
  const client = asSales(BASE);
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <ThreadScreen />
    </TreeBaseProvider>,
    client,
  );
  await screen.findByText(inbound.body ?? '');
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.chatMenu }));
  expect(screen.getByRole('button', { name: t.inbox.copy.phone })).toBeTruthy();
  expect(action()).toBeNull();
  await screen.unmount();
  await renderWithQuery(<AllStudentsScreen asTab />, asSales(BASE));
  await waitFor(() => expect(mockApi.reads()).not.toHaveLength(0));
  expect(action()).toBeNull();
});
