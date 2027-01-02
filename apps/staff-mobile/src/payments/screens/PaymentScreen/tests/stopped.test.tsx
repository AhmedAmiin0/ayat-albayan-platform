import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { balanceOf, OLD_SUB_ID, payment, subscription } from '@/payments/fixtures';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

const m = t.payments.mobile;

// The API names no current package once a course is stopped; what it owes is its stored decision.
const afterStop = (stop_owed_amount: number, paid: number) => ({
  ...balanceOf(
    subscription({
      id: OLD_SUB_ID,
      status: 'cancelled',
      cancel_kind: 'stopped',
      stop_owed_amount,
      paid,
    }),
  ),
  current: null,
});

beforeEach(() => jest.clearAllMocks());

test('a stopped course that owes: the form opens on it and sends its id', async () => {
  mockApi.onRead(() => afterStop(100, 50));
  mockApi.onWrite(() => payment());
  await renderWithQuery(<PaymentScreen />);
  await fireEvent.changeText(await screen.findByLabelText(t.payments.amount), '50');
  expect(screen.getByRole('header', { name: 'دفعة لـهدى' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
  await fireEvent.press(screen.getByRole('button', { name: m.record }));
  const body = expect.objectContaining({ subscriptionId: OLD_SUB_ID, amount: 50 });
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: '/payments', body }),
  );
});

test('a stopped course that owes nothing: no form', async () => {
  mockApi.onRead(() => afterStop(50, 50));
  await renderWithQuery(<PaymentScreen />);
  expect(await screen.findByText(t.subscriptions.empty)).toBeTruthy();
  expect(screen.queryByLabelText(t.payments.amount)).toBeNull();
});
