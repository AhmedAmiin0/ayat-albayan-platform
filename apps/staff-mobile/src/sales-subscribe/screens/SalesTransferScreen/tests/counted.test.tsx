import { act, screen, waitFor } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { salesKeys } from '@/core/lib/keys';
import { awayAndBack } from '@/payments/testing/away-and-back';
import { onTheWay } from '@/payments/testing/on-the-way';
import { PHONE } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  drawn,
  enterAmount,
  hundred,
  openTransfer,
  partPaid,
  pickChild,
  requestIdsOf,
  save,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';
import { earlierLine } from '@/test/money/earlier-line';

// A transfer whose answer was lost may be booked. The family's paid sum tells, once it is read
// after the save: a sum that moved before that says nothing of it.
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

const m = t.salesMoney;
const lost = new TypeError('Network request failed');
const lineDrops = () => {
  throw lost;
};

/** The first child's 100 of 180 is sent; from then on the family is read with the 100 paid. */
async function sent() {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  await enterAmount('100');
  const wire = onTheWay(mockApi);
  await save();
  family.now(partPaid);
  return { family, wire };
}

/** Its answer is lost, and the family is read after that. */
async function sentAndCounted() {
  const { family, wire } = await sent();
  await wire.refuse(lost);
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await family.settled();
  await drawn();
  return family;
}

async function savedAgain() {
  mockApi.onWrite(() => ({ ...hundred, replayed: true }));
  const before = transfersOf(mockApi).length;
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(before + 1));
  return new Set(requestIdsOf(mockApi)).size;
}

beforeEach(() => mockApi.reset());

test('counted when the screen is opened again: the rest is offered, and its press names the 100', async () => {
  const family = await sentAndCounted();
  await family.reopen();
  await pickChild('ريم');
  expect(amountField()).toHaveProp('value', '80');
  expect(screen.queryByText(t.payments.mobile.offline)).toBeNull();
  expect(await savedAgain()).toBe(1);
  const earlier = earlierLine(money(100, 'SAR'));
  expect(await screen.findByText(earlier)).toBeTruthy();
});

test('counted while its own screen stays open: the next press is still that transfer', async () => {
  await sentAndCounted();
  expect(amountField()).toHaveProp('value', '100');
  expect(await savedAgain()).toBe(1);
});

test('sent once more after it was counted, and lost again: still no part of the next one', async () => {
  const family = await sentAndCounted();
  mockApi.onWrite(lineDrops);
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
  await family.settled();
  await family.reopen();
  await pickChild('ريم');
  expect(amountField()).toHaveProp('value', '80');
});

test('the sum moved while the transfer was on its way: it is not counted by that', async () => {
  const { family, wire } = await sent();
  await family.again();
  await family.reopen();
  await pickChild('ريم');
  expect(await screen.findByRole('button', { name: m.saving })).toBeDisabled();
  await wire.refuse(lost);
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await family.settled();
  expect(amountField()).toHaveProp('value', '100');
  expect(await savedAgain()).toBe(1);
});

test('lost after its screen is closed, and nothing read since: it is not counted yet', async () => {
  const { family, wire } = await sent();
  await family.again();
  await family.close();
  mockApi.onRead(() => new Promise(() => undefined));
  await wire.refuse(lost);
  await family.open();
  await pickChild('ريم');
  expect(amountField()).toHaveProp('value', '100');
  expect(await savedAgain()).toBe(1);
});

test('a read begun before the booking answers after it: the old sum is not offered again', async () => {
  const { family, wire } = await sent();
  const old = Promise.withResolvers<typeof both>();
  mockApi.onRead(() => old.promise);
  await awayAndBack(family.client, salesKeys.family(PHONE));
  await family.close();
  family.now(partPaid);
  await wire.answer(hundred);
  await family.open();
  await act(async () => old.resolve(both));
  await family.settled();
  await pickChild('ريم');
  expect(amountField()).toHaveProp('value', '80');
});
