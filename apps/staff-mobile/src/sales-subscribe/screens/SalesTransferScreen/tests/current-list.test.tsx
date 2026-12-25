import { currentServerNow } from '@ab/client-core';
import type { SalesFamilyView } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { salesKeys } from '@/core/lib/keys';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen';
import { familyOf, kid, openSub, PHONE } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  drawn,
  enterAmount,
  hundred,
  save,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

// The app keeps the family's list over a restart, but not what it sent: only a list read now tells
// whether a transfer from before is booked.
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

const owes = (due: number) => familyOf(kid({ open: [openSub({ paid: 180 - due, due })] }));
const button = (name: string) => screen.queryByRole('button', { name });
const saveButton = () => button(t.salesMoney.saveTransfer);

let client: QueryClient;
beforeEach(() => {
  mockApi.reset();
  client = createTestQueryClient();
  const updatedAt = currentServerNow().getTime() - 60_000;
  client.setQueryData(salesKeys.family(PHONE), owes(180), { updatedAt });
});

test('nothing is saved on the list from before while it is read again', async () => {
  const wire = Promise.withResolvers<SalesFamilyView>();
  mockApi.onRead(() => wire.promise);
  await renderWithQuery(<SalesTransferScreen />, client);
  expect(await screen.findByLabelText(t.payments.amount)).toHaveProp('value', '180');
  expect(saveButton()).toBeNull();
  expect(button(t.common.loading)).toBeDisabled();

  await act(async () => wire.resolve(owes(80)));
  await waitFor(() => expect(saveButton()).toBeEnabled());
  expect(amountField()).toHaveProp('value', '80');
});

test('it cannot be read: the entry stays, and the button only reads it again', async () => {
  const wire = Promise.withResolvers<SalesFamilyView>();
  mockApi.onRead(() => wire.promise);
  await renderWithQuery(<SalesTransferScreen />, client);
  await enterAmount('100');
  await act(async () => wire.reject(new ApiError(500)));
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  expect(saveButton()).toBeNull();
  expect(amountField()).toHaveProp('value', '100');

  mockApi.onRead(() => owes(80));
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  await waitFor(() => expect(saveButton()).toBeEnabled());
  expect(screen.queryByText(t.common.loadFailed)).toBeNull();
});

test('offline it says so; a transfer sent before goes out again without that read', async () => {
  const lost = new TypeError('Network request failed');
  mockApi.onRead(() => owes(180));
  await renderWithQuery(<SalesTransferScreen />, client);
  await enterAmount('100');
  mockApi.onRead(() => Promise.reject(lost));
  mockApi.onWrite(() => Promise.reject(lost));
  await save();
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  await drawn();
  expect(saveButton()).toBeEnabled();
  mockApi.onWrite(() => hundred);
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
});
