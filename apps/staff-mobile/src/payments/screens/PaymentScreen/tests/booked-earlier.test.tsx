import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { PaymentView } from '@ab/money';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { packageFrom, paidOf } from '@/core/lib/money/format';
import { balanceOf, OLD_SUB_ID, payment, subscription } from '@/payments/fixtures';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { renderWithQuery } from '@/test/query';

// The server answers a known id with the first payment, whatever the amount sent with it now.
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
interface Body {
  clientRequestId: string;
  amount: number;
}
const sent = () => mockApi.writes().map((w) => w.body as Body);
const earlier = p.bookedEarlier.replace('{amount}', money(40, 'SAR'));
const amount = () => screen.findByLabelText(p.amount);
const record = () => fireEvent.press(screen.getByRole('button', { name: p.mobile.record }));

const older = (paid: number) => subscription({ id: OLD_SUB_ID, starts_on: '2026-08-27', paid });

/** Books every id once; the answer to the first press is lost on its way. */
function losingFirstAnswer() {
  const booked = new Map<string, PaymentView>();
  mockApi.onRead(() => {
    const paid = [...booked.values()].reduce((sum, b) => sum + b.amount, 0);
    return balanceOf(older(paid), subscription());
  });
  mockApi.onWrite(({ body }) => {
    const { clientRequestId, amount: value } = body as Body;
    const known = booked.get(clientRequestId) ?? payment({ amount: value });
    booked.set(clientRequestId, known);
    if (sent().length === 1) throw new TypeError('Network request failed');
    return known;
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

/** 40 was booked without an answer; then 60 was sent with the same id. */
async function correctAfterLostAnswer() {
  losingFirstAnswer();
  await renderWithQuery(<PaymentScreen />);
  await fireEvent.changeText(await amount(), '40');
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
  await record();
  await screen.findByText(p.mobile.offline);
  await fireEvent.changeText(await amount(), '60');
  await record();
  expect(await screen.findByText(earlier)).toBeTruthy();
}

test('the amount is corrected after a lost answer: it says what was recorded, then a new payment goes out', async () => {
  await correctAfterLostAnswer();
  expect(mockBack).not.toHaveBeenCalled();
  expect(screen.queryByText(p.mobile.offline)).toBeNull();
  expect(await amount()).toHaveProp('value', '60');
  expect(await screen.findByText(paidOf(older(40)))).toBeTruthy();

  await record();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(screen.queryByText(earlier)).toBeNull();
  const [lost, replayed, fresh] = sent();
  expect(sent().map((b) => b.amount)).toEqual([40, 60, 60]);
  expect(replayed?.clientRequestId).toBe(lost?.clientRequestId);
  expect(fresh?.clientRequestId).not.toBe(lost?.clientRequestId);
});

test('what was recorded earlier is about its package: another one picked does not say it', async () => {
  await correctAfterLostAnswer();
  await fireEvent.press(screen.getByRole('radio', { name: packageFrom(subscription()) }));
  expect(screen.queryByText(earlier)).toBeNull();
  expect(await amount()).toHaveProp('value', '60');
});
