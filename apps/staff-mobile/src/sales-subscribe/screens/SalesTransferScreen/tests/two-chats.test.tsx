import { act, screen, waitFor } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { onTheWay } from '@/payments/testing/on-the-way';
import { bookedText } from '@/sales-subscribe/lib/package-text';
import { familyOf, kid, openSub, salesPayment } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  drawn,
  enterAmount,
  hundred,
  openTransfer,
  requestIdsOf,
  save,
} from '@/sales-subscribe/testing/transfer-screen';
import { earlierLine } from '@/test/money/earlier-line';

// A family has two numbers, each with its own chat, and both chats list the same package.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
const father = { phone: '+966501112223' };
const mother = { phone: '+966501112224' };
const mockChat = { ...father };
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ ...mockChat }),
}));

const m = t.salesMoney;
const owed = familyOf(kid({ open: [openSub()] }));
const paid = familyOf(kid());
const partPaid = familyOf(kid({ open: [openSub({ paid: 100, due: 80 })] }));
const lost = new TypeError('Network request failed');
const saving = () => screen.findByRole('button', { name: m.saving });

/** The transfer is sent from the father's chat, and its screen is closed before the answer. */
async function sentFromTheFather(amount: number) {
  const family = await openTransfer(mockApi, owed);
  await enterAmount(String(amount));
  const wire = onTheWay(mockApi);
  await save();
  await family.close();
  Object.assign(mockChat, mother);
  return { family, wire };
}

beforeEach(() => {
  mockApi.reset();
  Object.assign(mockChat, father);
});

test('on its way from the other chat: it waits, and is told the answer', async () => {
  const { family, wire } = await sentFromTheFather(180);
  await family.open();
  expect(await saving()).toBeDisabled();
  family.now(paid);
  await wire.answer(salesPayment());
  await family.settled();
  await drawn();
  expect(screen.getByText(bookedText(salesPayment()))).toBeTruthy();
  expect(screen.queryByRole('button', { name: m.saveTransfer })).toBeNull();
  expect(requestIdsOf(mockApi)).toHaveLength(1);
});

test('its answer is lost, and nothing counts it yet: the press repeats its id', async () => {
  const { family, wire } = await sentFromTheFather(100);
  await wire.refuse(lost);
  await family.open();
  expect(amountField()).toHaveProp('value', '100');
  mockApi.onWrite(() => hundred);
  await save();
  await waitFor(() => expect(requestIdsOf(mockApi)).toHaveLength(2));
  expect(new Set(requestIdsOf(mockApi)).size).toBe(1);
});

test('a first read begun before the booking answers after it: the old sum is not offered', async () => {
  const { family, wire } = await sentFromTheFather(100);
  const old = Promise.withResolvers<typeof owed>();
  mockApi.onRead(() => old.promise);
  await family.open();
  family.now(partPaid);
  await wire.answer(hundred);
  await act(async () => old.resolve(owed));
  await family.settled();
  await drawn();
  expect(amountField()).toHaveProp('value', '80');
});

test('booked and counted before this chat was opened: its rest is offered, as any other', async () => {
  const { family, wire } = await sentFromTheFather(100);
  family.now(partPaid);
  await wire.answer(hundred);
  await family.open();
  await family.settled();
  await drawn();
  expect(screen.queryByText(bookedText(hundred))).toBeNull();
  expect(amountField()).toHaveProp('value', '80');
});

test('without an answer, and counted before this chat was opened: it asks for that one first', async () => {
  const { family, wire } = await sentFromTheFather(100);
  family.now(partPaid);
  await wire.refuse(lost);
  await family.open();
  await family.settled();
  await drawn();
  expect(amountField()).toHaveProp('value', '80');
  mockApi.onWrite(() => ({ ...hundred, replayed: true }));
  await save();
  await waitFor(() => expect(requestIdsOf(mockApi)).toHaveLength(2));
  expect(new Set(requestIdsOf(mockApi)).size).toBe(1);
  const earlier = earlierLine(money(100, 'SAR'));
  expect(await screen.findByText(earlier)).toBeTruthy();
});
