import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { familyOf, kid, openSub } from '@/sales-subscribe/testing/fixtures';
import {
  drawn,
  enterAmount,
  hundred,
  openTransfer,
  requestIdsOf,
  save,
} from '@/sales-subscribe/testing/transfer-screen';
import { onTheWay } from '@/payments/testing/on-the-way';
import { earlierLine } from '@/test/money/earlier-line';

// The first try got no answer and its screen was closed; the next one is made on another screen.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const said = earlierLine(money(100, 'SAR'));

async function pressedAgain(answer: { replayed?: boolean }, paid = 100) {
  mockApi.reset();
  const family = await openTransfer(mockApi, familyOf(kid({ open: [openSub()] })));
  mockApi.onWrite(() => Promise.reject(new TypeError('Network request failed')));
  await enterAmount('100');
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  family.now(familyOf(kid({ open: [openSub({ paid, due: 180 - paid })] })));
  await family.again();
  await family.reopen();
  mockApi.onWrite(() => ({ ...hundred, ...answer }));
  await enterAmount('100');
  await save();
  await waitFor(() => expect(requestIdsOf(mockApi)).toHaveLength(2));
  expect(await screen.findByRole('button', { name: t.salesMoney.done })).toBeTruthy();
  const isEarlier = answer.replayed === true;
  expect(screen.queryAllByText(t.salesMoney.becameSubscribed)).toHaveLength(isEarlier ? 0 : 1);
  expect(new Set(requestIdsOf(mockApi)).size).toBe(1);
}

test('this press booked it, though a colleague had paid: nothing is called an earlier one', async () => {
  await pressedAgain({ replayed: false });
  expect(screen.queryByText(said)).toBeNull();
});

test('the first try had booked it: it is an earlier one', async () => {
  await pressedAgain({ replayed: true });
  expect(screen.getByText(said)).toBeTruthy();
});

test('the first try had booked it, and it was refunded elsewhere: the sum is no proof', async () => {
  await pressedAgain({ replayed: true }, 0);
  expect(screen.getByText(said)).toBeTruthy();
});

test('an older server says nothing: a moved sum alone makes no earlier one of it', async () => {
  await pressedAgain({});
  expect(screen.queryByText(said)).toBeNull();
});

test('its day is corrected after a lost answer: what was booked is named as an earlier one', async () => {
  mockApi.reset();
  await openTransfer(mockApi, familyOf(kid({ open: [openSub()] })));
  mockApi.onWrite(() => Promise.reject(new TypeError('Network request failed')));
  await enterAmount('100');
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.payments.mobile.dayBefore }));
  mockApi.onWrite(() => ({ ...hundred, replayed: true }));
  await save();
  expect(await screen.findByText(said)).toBeTruthy();
});

test('on its way: nothing of the entry can be changed, as its answer takes its place', async () => {
  mockApi.reset();
  await openTransfer(mockApi, familyOf(kid({ open: [openSub()] })));
  const wire = onTheWay(mockApi);
  await enterAmount('100');
  await save();
  const back = () => screen.getByRole('button', { name: t.payments.mobile.dayBefore });
  const forth = () => screen.queryByRole('button', { name: t.payments.mobile.dayAfter });
  await fireEvent.press(back());
  expect(forth()).toBeNull();
  await wire.refuse(new TypeError('Network request failed'));
  await drawn();
  await fireEvent.press(back());
  expect(forth()).toBeTruthy();
});
