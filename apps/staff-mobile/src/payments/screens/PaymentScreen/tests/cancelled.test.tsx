import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { StudentBalanceView } from '@ab/money';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { packageFrom } from '@/core/lib/money/format';
import { balanceOf, OLD_SUB_ID, payment, SUB_ID, subscription } from '@/payments/fixtures';
import { balanceKey } from '@/payments/hooks/queries';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { renderWithQuery } from '@/test/query';

// Someone cancels the package while its payment is entered: the amount is meant for that package.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

const p = t.payments;
const why = p.error.subscription_cancelled;
const older = subscription({
  id: OLD_SUB_ID,
  starts_on: '2026-08-27',
  paid: 95,
  status: 'expired',
});
const running = subscription();
const cancelled = subscription({ status: 'cancelled', cancel_kind: 'unused' });
const without = (...packages: Parameters<typeof balanceOf>): StudentBalanceView => ({
  ...balanceOf(...packages),
  current: null,
});
const amount = () => screen.findByLabelText(p.amount);
const button = (disabled: boolean) =>
  screen.findByRole('button', { name: p.mobile.record, disabled });
const pill = (of: typeof running, checked: boolean) =>
  screen.getByRole('radio', { name: packageFrom(of), checked });
const sentTo = () =>
  mockApi.writes().map((w) => (w.body as { subscriptionId: string }).subscriptionId);

async function open(balance: StudentBalanceView) {
  mockApi.onRead(() => balance);
  const { client } = await renderWithQuery(<PaymentScreen />);
  await amount();
  const reread = (next: StudentBalanceView) => {
    mockApi.onRead(() => next);
    return act(async () => {
      await client.refetchQueries({ queryKey: balanceKey('s1') });
      await new Promise((drawn) => setTimeout(drawn, 0));
    });
  };
  return { client, reread };
}
async function enter() {
  await fireEvent.changeText(await amount(), '50');
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('a new read shows it cancelled: the entry stays, it says why and nothing can be sent', async () => {
  const { reread } = await open(balanceOf(running));
  await enter();
  await reread(without(cancelled));
  expect(await screen.findByText(why)).toBeTruthy();
  expect(await amount()).toHaveProp('value', '50');
  await fireEvent.press(await button(true));
  expect(sentTo()).toEqual([]);
});

test('only picked, nothing entered: the form does not move to another package by itself', async () => {
  const { reread } = await open(balanceOf(older, running));
  await fireEvent.press(pill(running, false));
  await reread(without(older, cancelled));
  expect(pill(cancelled, true)).toBeTruthy();
  expect(await button(true)).toBeTruthy();
});

test('refused as cancelled: it stays on that package until she picks another one herself', async () => {
  const { client } = await open(balanceOf(older, running));
  await fireEvent.press(pill(running, false));
  await enter();
  mockApi.onRead(() => without(older, cancelled));
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'subscription_cancelled' })));
  await fireEvent.press(await button(false));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await fireEvent.press(await button(true));
  expect(pill(cancelled, true)).toBeTruthy();
  expect(screen.getAllByText(why)).toHaveLength(1);
  expect(sentTo()).toEqual([SUB_ID]);

  mockApi.onWrite(() => payment({ amount: 50 }));
  await fireEvent.press(pill(older, false));
  expect(screen.queryByText(why)).toBeNull();
  expect(await amount()).toHaveProp('value', '50');
  await fireEvent.press(await button(false));
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(sentTo()).toEqual([SUB_ID, OLD_SUB_ID]);
});
