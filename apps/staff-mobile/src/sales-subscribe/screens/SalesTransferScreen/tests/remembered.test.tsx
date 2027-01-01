import { REMEMBERED_MS } from '@ab/client-core/money-save';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { act, cleanup, screen, waitFor } from '@testing-library/react-native';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';
import { familyOf, kid, openSub } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  drawn,
  enterAmount,
  requestIdsOf,
  save,
} from '@/sales-subscribe/testing/transfer-screen';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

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

beforeEach(() => mockApi.reset());
afterEach(() => jest.useRealTimers());

/** 100 is sent without an answer and its screen is closed. */
async function lostAndClosed() {
  mockApi.onRead(() => familyOf(kid({ open: [openSub()] })));
  mockApi.onWrite(() => {
    throw new TypeError('Network request failed');
  });
  const client = createTestQueryClient();
  // As in the app: only the save itself says how long it is known.
  client.setDefaultOptions({ ...client.getDefaultOptions(), mutations: {} });
  await renderWithQuery(<SalesTransferScreen />, client);
  await enterAmount('100');
  jest.useFakeTimers();
  await save();
  await act(() => jest.advanceTimersByTimeAsync(1));
  await cleanup();
  return client;
}

test('a transfer without an answer is known for almost an hour after its screen closed', async () => {
  const client = await lostAndClosed();
  await jest.advanceTimersByTimeAsync(REMEMBERED_MS - 60_000);
  jest.useRealTimers();

  await renderWithQuery(<SalesTransferScreen />, client);
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '100');
  await save();
  await drawn();
  await waitFor(() => expect(requestIdsOf(mockApi)).toHaveLength(2));
  expect(new Set(requestIdsOf(mockApi)).size).toBe(1);
});

test('a screen that stays open over the hour still asks for the transfer it found', async () => {
  const client = await lostAndClosed();
  await renderWithQuery(<SalesTransferScreen />, client);
  await act(() => jest.advanceTimersByTimeAsync(10));
  expect(screen.getByText(t.payments.mobile.offline)).toBeTruthy();
  await act(() => jest.advanceTimersByTimeAsync(REMEMBERED_MS + 60_000));
  expect(client.getMutationCache().getAll()).toHaveLength(0);
  expect(screen.getByText(t.payments.mobile.offline)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '100');
  await save();
  await act(() => jest.advanceTimersByTimeAsync(10));
  expect(requestIdsOf(mockApi)).toHaveLength(2);
  expect(new Set(requestIdsOf(mockApi)).size).toBe(1);
});
