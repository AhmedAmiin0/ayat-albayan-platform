import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { pickReceipt } from '@/core/lib/receipts/receipt';
import { openAndEnter, paymentServer, press, record } from '@/payments/testing/payment-form';
import { createTestQueryClient } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
jest.mock('@/core/lib/receipts/upload-receipt', () => ({ uploadReceipt: async () => 'up.jpg' }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

const thumb = () => screen.queryByLabelText(t.payments.receipt, { includeHiddenElements: true });
const enter = (amount: string) =>
  fireEvent.changeText(screen.getByLabelText(t.payments.amount), amount);

test('opened again during a save, with another amount: a photo picked now is kept and sent', async () => {
  const client = createTestQueryClient();
  const server = paymentServer(mockApi);
  const first = await openAndEnter(client);
  await record();
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  await first.unmount();
  await openAndEnter(client);
  await enter('60');
  const photo = { uri: 'file:///s.jpg', mime: 'image/jpeg', bytes: new ArrayBuffer(3), size: 3 };
  jest.mocked(pickReceipt).mockResolvedValue({ ...photo, mime: 'image/jpeg' });
  await press(t.payments.mobile.pickPhoto);
  await waitFor(() => expect(thumb()).toBeTruthy());
  await server.answers();
  expect(thumb()).toBeTruthy();
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await enter('60');
  await record();
  await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
  expect(mockApi.writes()[1]?.body).toMatchObject({ amount: 60, receiptPath: 'up.jpg' });
  expect(new Set(server.ids()).size).toBe(2);
});
