import { screen } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { onTheWay } from '@/payments/testing/on-the-way';
import { familyOf, kid, openSub } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  drawn,
  enterAmount,
  hundred,
  openTransfer,
  save,
} from '@/sales-subscribe/testing/transfer-screen';
import { earlierLine } from '@/test/money/earlier-line';

// The mother's chat keeps the list that it read before the father's chat sent a transfer.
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

const owed = familyOf(kid({ open: [openSub()] }));
const partPaid = familyOf(kid({ open: [openSub({ paid: 100, due: 80 })] }));

/** The father's 100 is on its way, and the mother's chat is the next to open. */
async function sentAfterHerRead() {
  mockApi.reset();
  Object.assign(mockChat, mother);
  const family = await openTransfer(mockApi, owed);
  await family.close();
  Object.assign(mockChat, father);
  await family.open();
  await enterAmount('100');
  const wire = onTheWay(mockApi);
  await save();
  await family.close();
  Object.assign(mockChat, mother);
  family.now(partPaid);
  return { family, wire };
}

test('booked before this chat opened on its old list: the rest, once the new one is read', async () => {
  const { family, wire } = await sentAfterHerRead();
  await wire.answer(hundred);
  await family.open();
  await family.settled();
  await drawn();
  expect(screen.queryByText(t.salesMoney.transferSaved)).toBeNull();
  expect(amountField()).toHaveProp('value', '80');
});

test('lost before that, and counted by the new list: the press is answered as an earlier try', async () => {
  const { family, wire } = await sentAfterHerRead();
  await wire.refuse(new TypeError('Network request failed'));
  await family.open();
  await family.settled();
  await drawn();
  mockApi.onWrite(() => ({ ...hundred, replayed: true }));
  await enterAmount('100');
  await save();
  const earlier = earlierLine(money(100, 'SAR'));
  expect(await screen.findByText(earlier)).toBeTruthy();
});
