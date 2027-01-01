import { screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { egp } from '@/earnings/lib/format';
import {
  confirm,
  earningsServer,
  enter,
  openAndEnter,
  openForm,
  press,
} from '@/earnings/testing/pay-screen';
import { createTestQueryClient } from '@/test/query';

// The first try never arrived and its form was closed; a colleague has paid by the next one.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 't1' }),
}));

test('this press is recorded: it is not called an earlier one', async () => {
  const server = earningsServer(mockApi);
  const client = createTestQueryClient();
  await openAndEnter(client, 40);
  await confirm();
  server.readsSay(50);
  await server.refuses(new TypeError('Network request failed'));
  await press(t.common.back);
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await openForm();
  await enter(40);
  await confirm();
  await waitFor(() => expect(server.ids()).toHaveLength(2));
  await server.answers();
  expect(await screen.findByText(t.earnings.saved)).toBeTruthy();
  expect(screen.queryByText(t.payments.bookedEarlier.replace('{amount}', egp(40)))).toBeNull();
  expect(server.bookings()).toEqual([40]);
});
