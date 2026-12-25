import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, pathKey, t } from '@ab/mobile-kit';
import { balanceOf, subscription } from '@/payments/fixtures';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { PayRow } from './PayRow';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (mockHref: string) => mockPush(mockHref) } }));

const serve = (balance: unknown) =>
  mockApi.onRead(async ({ path }) => {
    if (path === '/students/s1/balance') return balance;
    throw new ApiError(404);
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('a current package: the row with what it does opens the payment screen', async () => {
  serve(balanceOf(subscription({ status: 'active' })));
  await renderWithQuery(<PayRow studentId="s1" />);
  await fireEvent.press(await screen.findByRole('button', { name: t.courseCard.pay }));
  expect(mockPush).toHaveBeenCalledWith('/students/payment/s1');
});

test('no current package but one that owes: the row is there', async () => {
  const stopped = subscription({
    status: 'cancelled',
    cancel_kind: 'stopped',
    stop_owed_amount: 100,
  });
  serve({ ...balanceOf(stopped), current: null });
  await renderWithQuery(<PayRow studentId="s1" />);
  expect(await screen.findByRole('button', { name: t.courseCard.pay })).toBeTruthy();
  expect(screen.getByText(t.courseCard.hints.payOlder)).toBeTruthy();
  expect(screen.queryByText(t.courseCard.hints.pay)).toBeNull();
});

test('without payments.write: no row', async () => {
  serve(balanceOf(subscription({ status: 'active' })));
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['payments.read'] });
  await renderWithQuery(<PayRow studentId="s1" />, client);
  await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(screen.queryByRole('button', { name: t.courseCard.pay })).toBeNull();
});

test('no package: no row', async () => {
  serve(balanceOf());
  await renderWithQuery(<PayRow studentId="s1" />);
  await waitFor(() =>
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/students/s1/balance' }),
  );
  expect(screen.queryByRole('button', { name: t.courseCard.pay })).toBeNull();
});
