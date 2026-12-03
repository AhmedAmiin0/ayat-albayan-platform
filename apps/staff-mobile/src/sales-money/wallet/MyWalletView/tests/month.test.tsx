import type { NotificationItem } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { commissionPage, earnings, myCommission } from '@/sales-money/testing/fixtures';
import { MyWalletView } from '@/sales-money/wallet/MyWalletView';

const mockApiFetch = jest.fn();
const mockApi = mockCall();
mockApi.onRead((request) => mockApiFetch(request.path));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const ALL = '/sales/me/commissions?page=1&pageSize=20';
const july = (n = 1) => `/sales/me/commissions?month=2026-07&page=${n}&pageSize=20`;
const oneMonth = () => screen.getByRole('tab', { name: t.mobileSalesMoney.oneMonth });
const allMonths = () => screen.getByRole('tab', { name: t.assistants.ledger.allMonths });
let bell: NotificationItem[] = [];

/** Every month answers AB-1022; a chosen month answers its own code, e.g. AB-2026-07. */
function serve(over: { earningsDown?: boolean } = {}) {
  mockApiFetch.mockImplementation((path: string) => {
    if (path.startsWith('/sales/me/commissions')) {
      const month = /month=([\d-]+)/.exec(path)?.[1];
      const row = myCommission(
        month ? { id: month, student: { code: `AB-${month}`, name: 'x' } } : {},
      );
      return Promise.resolve(commissionPage([row]));
    }
    if (path.startsWith('/me/notifications'))
      return Promise.resolve({ items: bell, total: bell.length, page: 1, pageSize: 20, unread: 0 });
    if (over.earningsDown) return Promise.reject(new Error('down'));
    // The server's month, far from the device clock: the filter must start here.
    return Promise.resolve(earnings({ current_month: '2026-07' }));
  });
}
const calls = (path: string) => mockApiFetch.mock.calls.filter(([p]) => p === path).length;

async function openJuly() {
  await renderWithQuery(<MyWalletView />);
  await screen.findByTestId('wallet-EGP');
  await act(async () => fireEvent.press(oneMonth()));
  await screen.findByText(/AB-2026-07/);
}

beforeEach(() => {
  mockApiFetch.mockReset();
  bell = [];
});

test('every month by default: «كل الأشهر» selected, no month in the request', async () => {
  serve();
  await renderWithQuery(<MyWalletView />);
  await screen.findByTestId('wallet-EGP');
  expect(allMonths()).toBeSelected();
  expect(mockApiFetch).toHaveBeenCalledWith(ALL);
  expect(mockApiFetch.mock.calls.some(([p]) => String(p).includes('month='))).toBe(false);
});

test('«شهر محدد» starts from the server month and reads page 1 of that month', async () => {
  serve();
  await openJuly();
  expect(mockApiFetch).toHaveBeenCalledWith(july());
  expect(screen.queryByText(/AB-1022/)).toBeNull();
});

test('the arrow steps to the month before and reloads from page 1', async () => {
  serve();
  await openJuly();
  await act(async () =>
    fireEvent.press(screen.getByRole('button', { name: t.mobileFinance.month.prev })),
  );
  expect(await screen.findByText(/AB-2026-06/)).toBeTruthy();
  expect(mockApiFetch).toHaveBeenCalledWith(
    '/sales/me/commissions?month=2026-06&page=1&pageSize=20',
  );
});

test('the server month is the newest one: the next arrow stops there', async () => {
  serve();
  await openJuly();
  expect(screen.getByRole('button', { name: t.mobileFinance.month.next })).toBeDisabled();
});

test('back to «كل الأشهر» drops the month and shows every month again', async () => {
  serve();
  await openJuly();
  await act(async () => fireEvent.press(allMonths()));
  expect(await screen.findByText(/AB-1022/)).toBeTruthy();
  expect(screen.queryByText(/AB-2026-07/)).toBeNull();
});

test('a pull and the bell still refresh the chosen month', async () => {
  serve();
  const { client } = await renderWithQuery(<MyWalletView />);
  await screen.findByTestId('wallet-EGP');
  await act(async () => fireEvent.press(oneMonth()));
  await screen.findByText(/AB-2026-07/);
  await act(async () => screen.getByTestId('wallet-list').props.refreshControl.props.onRefresh());
  await waitFor(() => expect(calls(july())).toBe(2));
  bell = [
    {
      id: 'n1',
      kind: 'commission_earned',
      title: '',
      body: '',
      data: {},
      created_at: '2026-07-29T16:42:15Z',
      read_at: null,
    },
  ];
  await act(async () => client.refetchQueries({ queryKey: pathKey('/notifications/list') }));
  await waitFor(() => expect(calls(july())).toBe(3));
});

test('no balance from the server: no month filter, since only the server names the month', async () => {
  serve({ earningsDown: true });
  await renderWithQuery(<MyWalletView />);
  expect(await screen.findByText(t.sales.loadFailed)).toBeTruthy();
  expect(screen.queryByRole('tab', { name: t.mobileSalesMoney.oneMonth })).toBeNull();
});
