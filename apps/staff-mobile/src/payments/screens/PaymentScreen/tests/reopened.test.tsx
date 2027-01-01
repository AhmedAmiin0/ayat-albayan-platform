import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { StudentBalanceView } from '@ab/money';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { paidOf } from '@/core/lib/money/format';
import { balanceOf, subscription } from '@/payments/fixtures';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { losingFirstAnswer } from '@/payments/testing/losing-first-answer';
import { renderWithQuery } from '@/test/query';

// A form that lost its answer may send again: it knows the id. The next form does not, so it sends
// nothing before the balance says whether the first payment was booked.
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

const m = t.payments.mobile;
const paid = (value: number) => balanceOf(subscription({ paid: value }));
const button = (name: string) => screen.queryByRole('button', { name });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

async function enter() {
  await fireEvent.changeText(await screen.findByLabelText(t.payments.amount), '40');
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
}
/** 40 is booked, its answer is lost, and the balance is not read again: `reads` answers for it. */
async function loseAnswer(reads: () => Promise<StudentBalanceView>) {
  const server = losingFirstAnswer(mockApi, paid);
  const form = await renderWithQuery(<PaymentScreen />);
  await enter();
  mockApi.onRead(reads);
  await press(m.record);
  await screen.findByText(m.offline);
  return { server, form };
}
async function reopen({ form }: Awaited<ReturnType<typeof loseAnswer>>) {
  await form.unmount();
  await renderWithQuery(<PaymentScreen />, form.client);
  await enter();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('reopened while the balance is read again: nothing to press before it says 40 is booked', async () => {
  const wire = Promise.withResolvers<StudentBalanceView>();
  const lost = await loseAnswer(() => wire.promise);
  await reopen(lost);
  expect(button(m.record)).toBeNull();
  expect(button(t.common.loading)).toBeDisabled();

  await act(async () => wire.resolve(paid(40)));
  await waitFor(() => expect(button(m.record)).toBeEnabled());
  expect(screen.getByText(paidOf(subscription({ paid: 40 })))).toBeTruthy();
  expect(lost.server.bookings()).toEqual([40]);
});

test('reopened when the balance could not be read: it says so and offers only to read it again', async () => {
  const lost = await loseAnswer(() => Promise.reject(new ApiError(500)));
  await reopen(lost);
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  expect(button(m.record)).toBeNull();

  lost.server.readAgain();
  await press(t.mobile.retry);
  await waitFor(() => expect(button(m.record)).toBeEnabled());
  expect(screen.getByText(paidOf(subscription({ paid: 40 })))).toBeTruthy();
  expect(screen.queryByText(t.common.loadFailed)).toBeNull();
  expect(screen.getByLabelText(t.payments.amount)).toHaveProp('value', '40');
});

test('the form that lost the answer sends again without that read: one booking', async () => {
  const { server } = await loseAnswer(() => Promise.reject(new ApiError(500)));
  await press(m.record);
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(mockApi.writes()).toHaveLength(2);
  expect(server.bookings()).toEqual([40]);
});
