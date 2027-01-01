import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { packageFrom, paidOf } from '@/core/lib/money/format';
import { balanceOf, OLD_SUB_ID, payment, SUB_ID, subscription } from '@/payments/fixtures';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { onTheWay } from '@/payments/testing/on-the-way';
import { renderWithQuery } from '@/test/query';

// A phone may take seconds to read a picked photo: the form has gone on by then.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));

type Picked = Awaited<ReturnType<typeof ImagePicker.launchImageLibraryAsync>>;
type Method = 'bank' | 'wallet';

const p = t.payments;
const A = subscription({ id: OLD_SUB_ID, starts_on: '2026-08-27', paid: 50 });
const B = subscription();
const attachment = (n: number) => screen.queryByText(p.attachmentN.replace('{n}', String(n)));
const thumb = () => screen.queryByLabelText(p.receipt, { includeHiddenElements: true });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const choose = (pkg: typeof A) =>
  fireEvent.press(screen.getByRole('radio', { name: packageFrom(pkg) }));
const pickMethod = (method: Method) =>
  fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod[method] }));
const isOn = (pkg: typeof A) => expect(screen.getByText(paidOf(pkg))).toBeTruthy();
const sentTo = () =>
  mockApi.writes().map(({ body }) => (body as { subscriptionId: string }).subscriptionId);

let loading: ((picked: Picked) => void)[] = [];
/** The `n`th photo picked is read at last. */
const loads = (n: number) =>
  act(async () =>
    loading[n - 1]?.({
      canceled: false,
      assets: [{ uri: `file:///s-${n}.jpg`, width: 9, height: 9, base64: 'aGVsbG8=' }],
    }),
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.onRead(() => balanceOf(A, B));
  loading = [];
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockImplementation(() => new Promise((read) => void loading.push(read)));
});

/** 40 for the package A, and a photo that is still being read. */
async function pickedOnA(method: Method) {
  await renderWithQuery(<PaymentScreen />);
  await fireEvent.changeText(await screen.findByLabelText(p.amount), '40');
  await pickMethod(method);
  isOn(A);
  await press(p.mobile.pickPhoto);
}

describe.each<Method>(['bank', 'wallet'])('a photo that is read late, paid by %s', (method) => {
  const hasFile = () => expect([attachment(1), thumb()].filter(Boolean)).toHaveLength(1);
  const noFile = () => expect([attachment(1), thumb()]).toEqual([null, null]);

  test('another package is picked by then: the form stays on it, without the photo', async () => {
    await pickedOnA(method);
    await choose(B);
    await loads(1);
    isOn(B);
    noFile();
    mockApi.onWrite(() => payment({ amount: 40 }));
    await press(p.mobile.record);
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(sentTo()).toEqual([SUB_ID]);
  });

  test('the other package is being paid by then: the form hears the answer and closes', async () => {
    await pickedOnA(method);
    await choose(B);
    const wire = onTheWay(mockApi);
    await press(p.mobile.record);
    await loads(1);
    noFile();
    await wire.answer(payment({ amount: 40 }));
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(sentTo()).toEqual([SUB_ID]);
  });

  test('its own payment is on its way by then and is refused: the photo is there', async () => {
    await pickedOnA(method);
    const wire = onTheWay(mockApi);
    await press(p.mobile.record);
    await loads(1);
    await wire.refuse(new TypeError('Network request failed'));
    expect(await screen.findByText(p.mobile.offline)).toBeTruthy();
    isOn(A);
    hasFile();
  });

  test('the form is on its package again by then: the photo is there', async () => {
    await pickedOnA(method);
    await choose(B);
    await choose(A);
    await loads(1);
    isOn(A);
    hasFile();
  });
});

test('a photo removed while a second one is read stays removed', async () => {
  await pickedOnA('bank');
  await loads(1);
  await press(p.mobile.pickPhoto);
  await press(`${t.common.delete} · ${p.attachmentN.replace('{n}', '1')}`);
  await loads(2);
  expect(attachment(1)).toBeTruthy();
  expect(attachment(2)).toBeNull();
});

test('two photos read at once are both kept', async () => {
  await pickedOnA('bank');
  await press(p.mobile.pickPhoto);
  await loads(2);
  await loads(1);
  expect(attachment(2)).toBeTruthy();
});

test.each([
  ['bank', 'wallet'],
  ['wallet', 'bank'],
] as const)(
  'picked for %s, paid by %s by then: the photo goes where that keeps it',
  async (from, to) => {
    await pickedOnA(from);
    await pickMethod(to);
    await loads(1);
    expect(to === 'bank' ? attachment(1) : thumb()).toBeTruthy();
  },
);
