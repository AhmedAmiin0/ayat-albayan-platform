import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { balanceOf, OLD_SUB_ID, payment, subscription } from '@/payments/fixtures';
import { balanceKey } from '@/payments/hooks/queries';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { onTheWay } from '@/payments/testing/on-the-way';
import { renderWithQuery } from '@/test/query';

// The optimistic balance says «nothing owed» once the full rest is sent: the form must outlive it,
// or its answer, its reason and its clientRequestId are gone with it.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockUpload = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: mockUpload }) } },
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));

const p = t.payments;
const FIRST = p.attachmentN.replace('{n}', '1');
const SIGN_URL = '/payments/receipt-upload-url';
const path = `${OLD_SUB_ID}/a.jpg`;
const signed = { bucket: 'receipts', path, token: 'tok', signed_url: 'http://x/s' };
const photo = { uri: 'file:///s.jpg', width: 9, height: 9, base64: 'aGVsbG8=' };

/** It owes 100; the API names no current package once a course is stopped. */
const stopped = (paid: number) => ({
  ...balanceOf(
    subscription({
      id: OLD_SUB_ID,
      status: 'cancelled',
      cancel_kind: 'stopped',
      stop_owed_amount: 100,
      paid,
    }),
  ),
  current: null,
});
const posts = () => mockApi.writes().filter((w) => w.path === '/payments');
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.answer('POST', SIGN_URL, signed);
  mockUpload.mockResolvedValue({ data: {}, error: null });
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue({ canceled: false, assets: [{ ...photo, mimeType: 'image/jpeg' }] });
});

async function payTheRest() {
  await fireEvent.changeText(await screen.findByLabelText(p.amount), '50');
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.bank }));
  await press(p.mobile.pickPhoto);
  await screen.findByLabelText(FIRST);
  await press(p.mobile.record);
  await waitFor(() => expect(posts()).toHaveLength(1));
}

function expectFormKept() {
  expect(screen.queryByText(t.subscriptions.empty)).toBeNull();
  expect(screen.getByRole('header', { name: 'دفعة لـهدى' })).toBeTruthy();
  expect(screen.getByDisplayValue('50')).toBeTruthy();
  const bank = { name: t.enums.paymentMethod.bank, checked: true };
  expect(screen.getByRole('radio', bank)).toBeTruthy();
  expect(screen.getByLabelText(FIRST)).toBeTruthy();
}

test('saved: the form stands until the answer, then back once and nothing more is sent; the empty text never shows', async () => {
  let paid = 50;
  mockApi.onRead(() => stopped(paid));
  const wire = onTheWay(mockApi);
  const { client } = await renderWithQuery(<PaymentScreen />);
  await payTheRest();
  expect(client.getQueryData(balanceKey('s1'))).toMatchObject({ packages: [{ paid: 100 }] });
  expectFormKept();
  paid = 100;
  await wire.answer(payment({ id: 'p2', amount: 50 }));
  await waitFor(() => expect(mockBack).toHaveBeenCalled());
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expectFormKept();
  expect(mockBack).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: p.mobile.record, disabled: true }));
  expect(posts()).toHaveLength(1);
});

test('refused: it says why and keeps amount, method and slip; the second press sends the same id', async () => {
  mockApi.onRead(() => stopped(50));
  const wire = onTheWay(mockApi);
  await renderWithQuery(<PaymentScreen />);
  await payTheRest();
  await wire.refuse(new ApiError(400, { code: 'currency_mismatch', currency: 'SAR' }));
  const reason = p.error.currency_mismatch.replace('{currency}', 'SAR');
  expect(await screen.findByText(reason)).toBeTruthy();
  expectFormKept();
  await press(p.mobile.record);
  await waitFor(() => expect(posts()).toHaveLength(2));
  const [first, second] = posts().map((w) => w.body);
  expect(second).toEqual(first);
  expect(first).toMatchObject({ subscriptionId: OLD_SUB_ID, amount: 50, attachments: [path] });
  expect(mockBack).not.toHaveBeenCalled();
});
