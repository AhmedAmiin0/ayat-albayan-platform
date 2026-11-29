import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { familyOf, kid, openSub } from '@/sales-subscribe/testing/fixtures';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

// Cancelling a package made by mistake is allowed only while nothing is paid.

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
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

beforeEach(() => mockApiSend.mockReset().mockResolvedValue({}));

test('nothing paid: «إلغاء الباقة» → confirm → POST /sales/subscriptions/:id/cancel', async () => {
  const sub = openSub({ paid: 0 });
  mockApiFetch.mockImplementation(async (path: string) =>
    path.startsWith('/sales/packages/')
      ? { subscriptionId: sub.id, block: null, lessons: 0 }
      : familyOf(kid({ open: [sub] })),
  );
  await renderWithQuery(<SalesTransferScreen />);
  await screen.findByText(t.subscriptions.cancel.action);
  await fireEvent.press(screen.getByRole('button', { name: t.subscriptions.cancel.action }));
  const url = `/sales/subscriptions/${sub.id}/cancel`;
  await waitFor(async () => {
    const confirm = screen.queryByRole('button', { name: t.subscriptions.cancel.confirm });
    if (confirm) await fireEvent.press(confirm);
    expect(mockApiSend).toHaveBeenCalledWith('POST', url, { lessons: 0 });
  });
});

test('part paid: no cancel offered', async () => {
  mockApiFetch.mockResolvedValue(familyOf(kid({ open: [openSub({ paid: 100 })] })));
  await renderWithQuery(<SalesTransferScreen />);
  expect(await screen.findByText(t.salesMoney.saveTransfer)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.subscriptions.cancel.action })).toBeNull();
});
