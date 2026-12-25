import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { deviceNowMs } from '@ab/client-core';
import type { StudentBalanceView } from '@ab/money';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { packageFrom, paidOf } from '@/core/lib/money/format';
import { balanceOf, OLD_SUB_ID, payment, SUB_ID, subscription } from '@/payments/fixtures';
import { balanceKey } from '@/payments/hooks/queries';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { onTheWay } from '@/payments/testing/on-the-way';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockBack = jest.fn();
const mockParams = { id: 's1' };
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ ...mockParams }),
}));

const older = (paid: number) =>
  subscription({
    id: OLD_SUB_ID,
    starts_on: '2026-08-27',
    status: 'cancelled',
    cancel_kind: 'stopped',
    stop_owed_amount: 100,
    paid,
  });
const alone = (paid: number) => ({ ...balanceOf(older(paid)), current: null });
const amount = () => screen.findByLabelText(t.payments.amount);
const sentTo = () =>
  mockApi.writes().map((w) => (w.body as { subscriptionId: string }).subscriptionId);

/** Opened on a balance read ten minutes ago, while it is read again. */
async function openStale(saved: StudentBalanceView, fresh: StudentBalanceView) {
  const client = createTestQueryClient();
  client.setQueryData(balanceKey('s1'), saved, { updatedAt: deviceNowMs() - 600_000 });
  mockApi.onRead(() => fresh);
  await renderWithQuery(<PaymentScreen />, client);
  await waitFor(() => expect(client.isFetching()).toBe(0));
  return client;
}
const record = () =>
  fireEvent.press(screen.getByRole('button', { name: t.payments.mobile.record }));
async function pay(value: string) {
  await fireEvent.changeText(await amount(), value);
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
  await record();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockParams.id = 's1';
  mockApi.onWrite(() => payment());
});

test('nothing entered yet: the form follows the fresh balance to the package that owes now', async () => {
  await openStale(alone(50), balanceOf(older(100), subscription()));
  await pay('145');
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(sentTo()).toEqual([SUB_ID]);
});

test('nothing entered yet and the fresh balance owes nothing: it says so', async () => {
  await openStale(alone(50), alone(100));
  expect(await screen.findByText(t.subscriptions.empty)).toBeTruthy();
  expect(screen.queryByLabelText(t.payments.amount)).toBeNull();
});

test('the saved balance owed nothing, the fresh one does: the form opens and outlives its save', async () => {
  await openStale(alone(100), alone(50));
  const wire = onTheWay(mockApi);
  await pay('50');
  await waitFor(() => expect(sentTo()).toEqual([OLD_SUB_ID]));
  expect(screen.getByDisplayValue('50')).toBeTruthy();
  await wire.answer(payment({ amount: 50 }));
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
});

test('refused, and someone else paid it meanwhile: still that package, with what is paid now', async () => {
  mockApi.onRead(() => balanceOf(older(50), subscription()));
  const wire = onTheWay(mockApi);
  const { client } = await renderWithQuery(<PaymentScreen />);
  await pay('50');
  await waitFor(() => expect(sentTo()).toHaveLength(1));
  expect(screen.getByRole('radio', { name: packageFrom(older(50)), checked: true })).toBeTruthy();
  mockApi.onRead(() => balanceOf(older(100), subscription()));
  await wire.refuse(new ApiError(500));
  await screen.findByRole('button', { name: t.payments.mobile.record });
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(screen.getByText(paidOf(older(100)))).toBeTruthy();
  await record();
  await waitFor(() => expect(sentTo()).toEqual([OLD_SUB_ID, OLD_SUB_ID]));
});

test('only the method chosen: that is an entry too, the package stays when it is paid meanwhile', async () => {
  const client = await openStale(alone(50), alone(50));
  const wallet = { name: t.enums.paymentMethod.wallet };
  await fireEvent.press(await screen.findByRole('radio', wallet));
  mockApi.onRead(() => alone(100));
  await act(async () => {
    await client.refetchQueries({ queryKey: balanceKey('s1') });
    await new Promise((drawn) => setTimeout(drawn, 0));
  });
  expect(await screen.findByText(paidOf(older(100)))).toBeTruthy();
  expect(screen.getByRole('radio', { ...wallet, checked: true })).toBeTruthy();
});

test('another student in the same screen starts afresh', async () => {
  const client = createTestQueryClient();
  client.setQueryData(balanceKey('s1'), alone(50));
  client.setQueryData(balanceKey('s2'), balanceOf(subscription()));
  const { rerender } = await renderWithQuery(<PaymentScreen />, client);
  await fireEvent.changeText(await amount(), '50');
  mockParams.id = 's2';
  await rerender(<PaymentScreen />);
  expect((await amount()).props.value).toBe('');
  await pay('145');
  await waitFor(() => expect(sentTo()).toEqual([SUB_ID]));
});
