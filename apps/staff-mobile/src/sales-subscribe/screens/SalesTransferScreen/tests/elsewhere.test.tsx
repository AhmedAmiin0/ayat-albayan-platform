import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { onTheWay } from '@/payments/testing/on-the-way';
import { chatImage } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  brotherOnly,
  drawn,
  hundred,
  openTransfer,
  partPaid,
  pickChild,
  save,
  saveThenLookAway,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';

// An answer that comes while the other child's package is on the screen belongs to the package it
// was asked for: it is neither lost with that form nor told on the wrong one.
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
const slipName = m.attachmentN.replace('{n}', '1');

beforeEach(() => mockApi.reset());

test('booked: the screen she is on says so, until she has seen the confirmation', async () => {
  const { family, wire } = await saveThenLookAway(mockApi);
  const line = `${m.transferSaved} · ريم · ${money(100, 'SAR')}`;
  expect(screen.queryByText(line)).toBeNull();
  family.now(brotherOnly);
  await wire.answer(hundred);
  expect(await screen.findByText(line)).toBeTruthy();
  await family.settled();
  expect(amountField()).toHaveProp('value', '50');
  family.now(partPaid);
  await family.again();
  await pickChild('ريم');
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  expect(screen.queryByText(line)).toBeNull();
  await pickChild('سالم');
  expect(screen.queryByText(line)).toBeNull();
});

test('refused: the reason stands under her entry when she comes back', async () => {
  const { family, wire } = await saveThenLookAway(mockApi);
  await wire.refuse(new ApiError(400, { code: 'currency_mismatch', currency: 'SAR' }));
  await family.settled();
  await drawn();
  const reason = m.error.currency_mismatch.replace('{currency}', 'SAR');
  expect(screen.queryByText(reason)).toBeNull();
  await pickChild('ريم');
  expect(await screen.findByText(reason)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '100');
});

test('refused and pressed again: it is saving, without the old reason', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  mockApi.onWrite(() => {
    throw new ApiError(400, { code: 'currency_mismatch', currency: 'SAR' });
  });
  await save();
  const reason = m.error.currency_mismatch.replace('{currency}', 'SAR');
  expect(await screen.findByText(reason)).toBeTruthy();
  await family.settled();
  onTheWay(mockApi);
  await save();
  expect(await screen.findByRole('button', { name: m.saving })).toBeDisabled();
  expect(screen.queryByText(reason)).toBeNull();
});

test('refused as cancelled and gone from the list: the entry is still there with the reason', async () => {
  const { family, wire } = await saveThenLookAway(mockApi);
  family.now(brotherOnly);
  await wire.refuse(new ApiError(409, { code: 'subscription_cancelled' }));
  await family.settled();
  await drawn();
  await pickChild('ريم');
  expect(await screen.findByText(t.payments.error.subscription_cancelled)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '100');
  expect(screen.getByRole('button', { name: m.saveTransfer })).toBeDisabled();
});

test('still on its way when she comes back: the button waits, and nothing is called paid', async () => {
  const { family, wire } = await saveThenLookAway(mockApi);
  family.now(brotherOnly);
  await family.again();
  await pickChild('ريم');
  expect(await screen.findByRole('button', { name: m.saving })).toBeDisabled();
  expect(screen.queryByText(m.noLongerDue)).toBeNull();
  await wire.answer(hundred);
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  expect(transfersOf(mockApi)).toHaveLength(1);
});

test('a chat file copied meanwhile: it waits on the package it was picked for', async () => {
  await openTransfer(mockApi, both);
  await pickChild('ريم');
  mockApi.onRead(({ path }) =>
    path.startsWith('/sales/money/chat-receipts/')
      ? { url: 'https://x/t.jpg', expires_at: '', mime: 'image/jpeg' }
      : [chatImage],
  );
  await fireEvent.press(screen.getByRole('button', { name: m.receiptFromChat }));
  const wire = onTheWay(mockApi);
  await fireEvent.press(
    await screen.findByRole('button', { name: new RegExp(chatImage.caption ?? '') }),
  );
  await pickChild('سالم');
  await wire.answer({ receipt_path: 'sub/chat-1.jpg' });
  await drawn();
  expect(screen.queryByText(slipName)).toBeNull();
  await pickChild('ريم');
  expect(await screen.findByText(slipName)).toBeTruthy();
});
