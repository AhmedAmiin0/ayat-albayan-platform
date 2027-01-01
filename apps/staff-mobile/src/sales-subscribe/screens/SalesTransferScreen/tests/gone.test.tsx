import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { familyOf, kid, openSub } from '@/sales-subscribe/testing/fixtures';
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

// The server books a transfer even for a package that is paid in full: once the family's list no
// longer has the package, this form is the only place that can stop a second one.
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
const saveButton = (disabled: boolean) =>
  screen.findByRole('button', { name: m.saveTransfer, disabled });

beforeEach(() => mockApi.reset());

test('someone else pays the package while its transfer is entered: it says so and sends nothing', async () => {
  const family = await openTransfer(mockApi, oneOpen);
  await fireEvent.changeText(await screen.findByLabelText(m.note), 'من الأب');
  expect(await saveButton(false)).toBeTruthy();
  family.now(noneOpen);
  await family.again();
  expect(await screen.findByText(m.noLongerDue)).toBeTruthy();
  expect(screen.getByLabelText(m.note)).toHaveProp('value', 'من الأب');
  await fireEvent.press(await saveButton(true));
  expect(transfersOf(mockApi)).toHaveLength(0);
  expect(screen.queryByRole('button', { name: t.subscriptions.cancel.action })).toBeNull();
});

test('the answer is lost and the family then shows it paid: no second transfer goes out', async () => {
  const family = await openTransfer(mockApi, oneOpen);
  await enterAmount('180');
  mockApi.onWrite(() => {
    throw new TypeError('Network request failed');
  });
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  family.now(noneOpen);
  await family.again();
  expect(await screen.findByText(m.noLongerDue)).toBeTruthy();
  expect(screen.queryByText(t.payments.mobile.offline)).toBeNull();
  await fireEvent.press(await saveButton(true));
  expect(transfersOf(mockApi)).toHaveLength(1);
});

test('the package comes back into the list: its transfer can be saved again', async () => {
  const family = await openTransfer(mockApi, oneOpen);
  await enterAmount('100');
  family.now(noneOpen);
  await family.again();
  expect(await saveButton(true)).toBeTruthy();
  family.now(oneOpen);
  await family.again();
  expect(await saveButton(false)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '100');
  expect(screen.queryByText(m.noLongerDue)).toBeNull();
});

test('only picked, nothing entered: the list alone decides', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  family.now(brotherOnly);
  await family.again();
  await waitFor(() => expect(amountField()).toHaveProp('value', '90'));
  expect(screen.queryByText(m.noLongerDue)).toBeNull();
});
