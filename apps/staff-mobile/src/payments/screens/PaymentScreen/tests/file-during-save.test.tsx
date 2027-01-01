import { act, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { openAndEnter, paymentServer, press, record } from '@/payments/testing/payment-form';
import { createTestQueryClient } from '@/test/query';

// A slip that is picked while a payment of its package is on its way goes with the next press.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/receipts/upload-receipt', () => ({
  ...jest.requireActual('@/core/lib/receipts/upload-receipt'),
  uploadReceipt: async () => 'slip.jpg',
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));

type Picked = Awaited<ReturnType<typeof ImagePicker.launchImageLibraryAsync>>;

const p = t.payments;
const photo: Picked = {
  canceled: false,
  assets: [{ uri: 'file:///s.jpg', width: 9, height: 9, base64: 'aGVsbG8=' }],
};
const sent = (times: number) => waitFor(() => expect(mockApi.writes()).toHaveLength(times));
const slips = () =>
  mockApi.writes().map(({ body }) => (body as { receiptPath?: string }).receiptPath);

test('a photo read while its payment is on its way goes with the retry, under the same id', async () => {
  const server = paymentServer(mockApi);
  const read = Promise.withResolvers<Picked>();
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockReturnValue(read.promise);
  await openAndEnter(createTestQueryClient());
  await press(p.mobile.pickPhoto);
  await record();
  await sent(1);
  await act(async () => read.resolve(photo));
  await server.refuses(new TypeError('Network request failed'));
  await record();
  await sent(2);
  await server.answers();
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(new Set(server.ids()).size).toBe(1);
  expect(server.bookings()).toEqual([40]);
  expect(slips()).toEqual([undefined, 'slip.jpg']);
});
