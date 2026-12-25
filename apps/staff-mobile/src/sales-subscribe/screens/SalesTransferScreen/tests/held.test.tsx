import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { onTheWay } from '@/payments/testing/on-the-way';
import { familyOf, kid, openSub, salesPayment, SUB } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  brotherOnly,
  enterAmount,
  noneOpen,
  openTransfer,
  pickChild,
  save,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';

// The family is read again while a transfer is being entered or saved, and the package may have
// left its list: what was entered must never move to another child's package.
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
const oneOpen = familyOf(kid({ open: [openSub()] }));
const refuseAsCancelled = () =>
  mockApi.onWrite(() => {
    throw new ApiError(409, { code: 'subscription_cancelled' });
  });

beforeEach(() => mockApi.reset());

test('refused as cancelled, one other package left: the entry, its child and the reason stay', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  await enterAmount('100');
  await fireEvent.changeText(screen.getByLabelText(m.note), 'من الأب');
  family.now(brotherOnly);
  refuseAsCancelled();
  await save();
  expect(await screen.findByText(t.payments.error.subscription_cancelled)).toBeTruthy();
  await family.settled();
  expect(amountField()).toHaveProp('value', '100');
  expect(screen.getByLabelText(m.note)).toHaveProp('value', 'من الأب');
  expect(screen.getByRole('radio', { name: new RegExp('ريم'), checked: true })).toBeTruthy();
  expect(transfersOf(mockApi)).toMatchObject([{ body: { subscriptionId: SUB, amount: 100 } }]);
});

test('refused and nothing of the family is owed any more: the form stays with the reason', async () => {
  const family = await openTransfer(mockApi, oneOpen);
  family.now(noneOpen);
  refuseAsCancelled();
  await save();
  expect(await screen.findByText(t.payments.error.subscription_cancelled)).toBeTruthy();
  await family.settled();
  expect(amountField()).toHaveProp('value', '180');
  expect(screen.queryByText(m.nothingDue)).toBeNull();
});

test('the family shows it paid before the save is answered: the confirmation still comes', async () => {
  const family = await openTransfer(mockApi, oneOpen);
  const wire = onTheWay(mockApi);
  await save();
  family.now(noneOpen);
  await family.again();
  expect(amountField()).toBeTruthy();
  expect(screen.queryByText(m.noLongerDue)).toBeNull();
  await wire.answer(salesPayment());
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
});

test('nothing entered yet and nothing is owed any more: it says so', async () => {
  const family = await openTransfer(mockApi, oneOpen);
  family.now(noneOpen);
  await family.again();
  expect(await screen.findByText(m.nothingDue)).toBeTruthy();
  expect(screen.queryByLabelText(t.payments.amount)).toBeNull();
});

test('nothing entered yet and less is owed now: the amount offered is what is still owed', async () => {
  const family = await openTransfer(mockApi, oneOpen);
  expect(amountField()).toHaveProp('value', '180');
  family.now(familyOf(kid({ open: [openSub({ paid: 100, due: 80 })] })));
  await family.again();
  await waitFor(() => expect(amountField()).toHaveProp('value', '80'));
});

test('another package picked after an entry: its own amount, nothing carried over', async () => {
  await openTransfer(mockApi, both);
  await pickChild('ريم');
  await enterAmount('100');
  await pickChild('سالم');
  expect(amountField()).toHaveProp('value', '90');
});
