import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { onTheWay } from '@/payments/testing/on-the-way';
import { familyOf, kid, openSub, salesPayment, SUB } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  brotherKid,
  brotherOnly,
  enterAmount,
  openTransfer,
  pickChild,
  requestIdsOf,
  save,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';

// What is entered, its slip and its clientRequestId belong to the package they were entered for: a
// look at the other child in between loses none of them, and moves none of them.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const m = t.salesMoney;
const slip = {
  uri: 'file:///cache/slip.jpg',
  width: 900,
  height: 1200,
  base64: 'aGVsbG8=',
  mimeType: 'image/jpeg',
};
const slipName = m.attachmentN.replace('{n}', '1');

beforeEach(() => mockApi.reset());

/** The gallery hands its photo over only when the test says so. */
async function photoOnTheWay() {
  const gallery = new Map<'give', (picked: ImagePicker.ImagePickerResult) => void>();
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockImplementation(() => new Promise((give) => gallery.set('give', give)));
  await fireEvent.press(screen.getByRole('button', { name: m.receiptLibrary }));
  await waitFor(() => expect(gallery.has('give')).toBe(true));
  return () =>
    act(async () => {
      gallery.get('give')?.({ canceled: false, assets: [slip] });
      await new Promise((read) => setTimeout(read, 0));
    });
}

test('a photo that arrives after the other child was picked: the screen stays, the photo waits', async () => {
  await openTransfer(mockApi, both);
  await pickChild('ريم');
  const give = await photoOnTheWay();
  await pickChild('سالم');
  await enterAmount('50');
  await give();
  expect(screen.getByRole('radio', { name: /سالم/, checked: true })).toBeTruthy();
  expect(amountField()).toHaveProp('value', '50');
  expect(screen.queryByText(slipName)).toBeNull();
  await pickChild('ريم');
  expect(await screen.findByText(slipName)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '180');
});

test('the answer is lost and the other child is looked at: the second press sends the same id', async () => {
  await openTransfer(mockApi, both);
  await pickChild('ريم');
  await enterAmount('100');
  mockApi.onWrite(() => {
    throw new TypeError('Network request failed');
  });
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await pickChild('سالم');
  await pickChild('ريم');
  expect(amountField()).toHaveProp('value', '100');
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
  const same = { subscriptionId: SUB, amount: 100, clientRequestId: requestIdsOf(mockApi)[0] };
  expect(transfersOf(mockApi)).toMatchObject([{ body: same }, { body: same }]);
});

test('booked while the other child is on the screen: told once, then the next is a new one', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  await enterAmount('100');
  const wire = onTheWay(mockApi);
  await save();
  await pickChild('سالم');
  await enterAmount('50');
  family.now(familyOf(kid({ open: [openSub({ paid: 100, due: 80 })] }), brotherKid));
  await wire.answer({ ...salesPayment(), amount: 100 });
  await family.settled();
  await pickChild('ريم');
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  expect(screen.queryByLabelText(t.payments.amount)).toBeNull();
  await pickChild('سالم');
  await pickChild('ريم');
  await waitFor(() => expect(amountField()).toHaveProp('value', '80'));
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
  expect(transfersOf(mockApi)[1]).toMatchObject({ body: { subscriptionId: SUB, amount: 80 } });
  const [first, second] = requestIdsOf(mockApi);
  expect(second).not.toBe(first);
});

test('another package has another id', async () => {
  await openTransfer(mockApi, both);
  mockApi.onWrite(() => {
    throw new TypeError('Network request failed');
  });
  await pickChild('ريم');
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await pickChild('سالم');
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
  const [first, second] = requestIdsOf(mockApi);
  expect(second).not.toBe(first);
});

test('back on the only package left: its own entry and id, not a fresh form', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('سالم');
  await enterAmount('50');
  mockApi.onWrite(() => {
    throw new TypeError('Network request failed');
  });
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await pickChild('ريم');
  family.now(brotherOnly);
  await family.again();
  await waitFor(() => expect(amountField()).toHaveProp('value', '50'));
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
  const [first, second] = requestIdsOf(mockApi);
  expect(second).toBe(first);
});
