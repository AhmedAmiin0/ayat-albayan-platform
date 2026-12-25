import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { bookedText, dueText } from '@/sales-subscribe/lib/package-text';
import { familyOf, kid, openSub, salesPayment } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  brotherOnly,
  drawn,
  enterAmount,
  hundred,
  openTransfer,
  partPaid,
  pickChild,
  save,
  saveThenLookAway,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';

// A booking belongs to its package. Until the family is read again its old rest is still listed,
// and a form for it would book the same transfer twice.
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
const lineDown = () => {
  throw new TypeError('Network request failed');
};

/** «ريم»'s 100 goes out twice: the second press comes before the screen has drawn the first. */
async function pressedTwice() {
  const family = await openTransfer(mockApi, both);
  await pickChild('سالم');
  await enterAmount('50');
  await pickChild('ريم');
  await enterAmount('100');
  const answers: (() => Promise<void>)[] = [];
  const answered = (answer: (payment: unknown) => void) => () => act(async () => answer(hundred));
  mockApi.onWrite(() => new Promise((answer) => answers.push(answered(answer))));
  const button = screen.getByRole('button', { name: m.saveTransfer });
  await act(async () => {
    await Promise.all([fireEvent.press(button), fireEvent.press(button)]);
  });
  family.now(partPaid);
  return { answers, family };
}

const confirmed = async () => {
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  expect(screen.queryByRole('button', { name: m.saveTransfer })).toBeNull();
};

beforeEach(() => mockApi.reset());

test('the family cannot be read after a booking: the package shows it, however often she looks', async () => {
  const { family, wire } = await saveThenLookAway(mockApi);
  mockApi.onRead(lineDown);
  await wire.answer(hundred);
  await family.settled();
  await pickChild('ريم');
  await confirmed();
  expect(screen.queryByText(dueText(openSub()))).toBeNull();
  await pickChild('سالم');
  expect(screen.queryByText(bookedText(hundred))).toBeNull();
  expect(amountField()).toHaveProp('value', '50');
  await pickChild('ريم');
  await confirmed();
  expect(transfersOf(mockApi)).toHaveLength(1);
});

test('paid in full on the screen with another entry open: the way to that entry stays', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('سالم');
  await enterAmount('50');
  await pickChild('ريم');
  mockApi.onWrite(() => salesPayment());
  family.now(brotherOnly);
  await save();
  await confirmed();
  await family.settled();
  await drawn();
  expect(screen.getByRole('radio', { name: /ريم/, checked: true })).toBeTruthy();
  await pickChild('ريم');
  await confirmed();
  await pickChild('سالم');
  expect(amountField()).toHaveProp('value', '50');
});

test('nothing entered for another package: the confirmation stands alone', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  mockApi.onWrite(() => salesPayment());
  await save();
  await confirmed();
  await family.settled();
  expect(screen.queryByRole('radio')).toBeNull();
});

test('the answer is lost and the amount is changed: the earlier amount is what it says', async () => {
  await openTransfer(mockApi, familyOf(kid({ open: [openSub()] })));
  await enterAmount('100');
  mockApi.onWrite(lineDown);
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await enterAmount('150');
  mockApi.onWrite(() => hundred);
  await save();
  await confirmed();
  const earlier = t.payments.bookedEarlier.replace('{amount}', money(100, 'SAR'));
  expect(screen.getByText(earlier)).toBeTruthy();
});

test('one press answered twice: the second answer leaves the next transfer alone', async () => {
  const { answers, family } = await pressedTwice();
  await answers[0]?.();
  await confirmed();
  await family.settled();
  await drawn();
  await pickChild('سالم');
  await pickChild('ريم');
  await enterAmount('80');
  await answers[1]?.();
  await family.settled();
  expect(amountField()).toHaveProp('value', '80');
  await fireEvent.press(screen.getByRole('button', { name: m.saveTransfer }));
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(3));
});
