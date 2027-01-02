import { earlierWords } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { packageFrom, paidOf } from '@/core/lib/money/format';
import { balanceOf, OLD_SUB_ID, payment, subscription } from '@/payments/fixtures';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { losingFirstAnswer } from '@/payments/testing/losing-first-answer';
import { onTheWay } from '@/payments/testing/on-the-way';
import { renderWithQuery } from '@/test/query';
import { earlierLine } from '@/test/money/earlier-line';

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
const earlier = earlierLine(money(40, 'SAR'));
const amount = () => screen.findByLabelText(p.amount);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const record = () => press(p.mobile.record);
const older = (paid: number) => subscription({ id: OLD_SUB_ID, starts_on: '2026-08-27', paid });
const pill = (of: ReturnType<typeof subscription>) =>
  screen.getByRole('radio', { name: packageFrom(of) });

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

/** 40 was booked without an answer, the balance was read again; then 60 is typed over it. */
async function correctAfterLostAnswer() {
  const server = losingFirstAnswer(mockApi, (paid) => balanceOf(older(paid), subscription()));
  await renderWithQuery(<PaymentScreen />);
  await fireEvent.changeText(await amount(), '40');
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
  await record();
  await screen.findByText(p.mobile.offline);
  await screen.findByText(paidOf(older(40)));
  await fireEvent.changeText(await amount(), '60');
  return server;
}

test('the amount is corrected after a lost answer: it says what was recorded, then a new payment goes out', async () => {
  await correctAfterLostAnswer();
  await record();
  expect(await screen.findByText(earlier)).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
  expect(screen.queryByText(p.mobile.offline)).toBeNull();
  await screen.findByRole('button', { name: p.mobile.record });
  expect(screen.getByText(paidOf(older(40)))).toBeTruthy();
  const rest = money(older(40).price - 40, 'SAR');
  const named = earlierWords(p, { amount: money(40, 'SAR'), rest, same: false });
  expect(screen.getByText(named)).toBeTruthy();
  expect(await amount()).toHaveProp('value', '');
  await record();
  expect(screen.getByText(t.common.required)).toBeTruthy();
  expect(sent()).toHaveLength(2);

  await fireEvent.changeText(await amount(), '60');
  await record();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(screen.queryByText(earlier)).toBeNull();
  const [lost, replayed, fresh] = sent();
  expect(sent().map((b) => b.amount)).toEqual([40, 60, 60]);
  expect(replayed?.clientRequestId).toBe(lost?.clientRequestId);
  expect(fresh?.clientRequestId).not.toBe(lost?.clientRequestId);
});

test.each([
  ['the server fails', new ApiError(500)],
  ['no network', new TypeError('Network request failed')],
])(
  'after that the balance cannot be read, %s: the amount not recorded is not in it',
  async (_why, down) => {
    const server = await correctAfterLostAnswer();
    mockApi.onRead(() => Promise.reject(down));
    await record();
    expect(await screen.findByText(earlier)).toBeTruthy();
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    expect(screen.getByText(paidOf(older(40)))).toBeTruthy();
    expect(screen.queryByText(p.mobile.offline)).toBeNull();
    expect(screen.queryByRole('button', { name: p.mobile.record })).toBeNull();

    server.readAgain();
    await press(t.mobile.retry);
    expect(await screen.findByRole('button', { name: p.mobile.record })).toBeEnabled();
    expect(screen.queryByText(t.common.loadFailed)).toBeNull();
    expect(server.bookings()).toEqual([40]);
  },
);

test('another package is picked only once the answer is there: it is about the one it was sent for', async () => {
  await correctAfterLostAnswer();
  const wire = onTheWay(mockApi);
  await record();
  await waitFor(() => expect(sent()).toHaveLength(2));
  expect(pill(subscription())).toBeDisabled();
  await fireEvent.press(pill(subscription()));
  await wire.answer(payment({ amount: 40 }));
  expect(await screen.findByText(earlier)).toBeTruthy();
  expect(pill(older(40))).toBeChecked();

  await fireEvent.press(pill(subscription()));
  expect(pill(subscription())).toBeChecked();
  expect(screen.queryByText(earlier)).toBeNull();
  expect(await amount()).toHaveProp('value', '');
});
