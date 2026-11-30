import { bySend, mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t, ltr } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { familyOf, kid, openSub, salesPayment, SUB } from '@/sales-subscribe/testing/fixtures';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';

// A transfer below the package price leaves it unpaid, and she is told before saving.
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(async () => familyOf(kid({ open: [openSub({ price: 81, due: 81 })] })));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));
jest.mock('expo-image-picker', () => ({}));

const shortBy = (n: string) =>
  t.packagePayment.shortfall
    .replace('{amount}', ltr(n))
    .replace('{currency}', t.pricing.currencies.SAR);

beforeEach(() => {
  jest.clearAllMocks();
  mockApiSend.mockResolvedValue(salesPayment('trial'));
});

test('the due prefilled covers it: no note; 80 against 81: the note, and saving still goes', async () => {
  await renderWithQuery(<SalesTransferScreen />);
  const amount = await screen.findByLabelText(t.payments.amount);
  expect(amount).toHaveProp('value', '81');
  expect(screen.queryByText(shortBy('1'))).toBeNull();
  await fireEvent.changeText(amount, '80');
  expect(screen.getByText(shortBy('1'))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.salesMoney.saveTransfer }));
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenCalledWith(
      'POST',
      '/sales/payments',
      expect.objectContaining({ subscriptionId: SUB, amount: 80 }),
    ),
  );
});
