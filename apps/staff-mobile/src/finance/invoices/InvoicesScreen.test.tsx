import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { INVOICE } from '@/finance/shared/fixtures';
import { InvoicesScreen } from './InvoicesScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const page = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 25 });

test('each invoice shows its students, date, kind and whether a payment was recorded from it', async () => {
  mockApi.onRead(() =>
    page([
      INVOICE(1),
      INVOICE(2, {
        students: [{ id: 'b', name: 'محمد', code: 'AB-2' }],
        payment_id: 'pay1',
        kind: 'makeup',
      }),
    ]),
  );
  await renderWithQuery(<InvoicesScreen />);
  expect(await screen.findByText('سهيلة')).toBeTruthy();
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({
      method: 'GET',
      path: expect.stringMatching(/^\/invoices\/recent\?/),
    }),
  );
  expect(screen.getByText(t.mobileFinance.invoices.notRecorded)).toBeTruthy();
  expect(screen.getByText(t.finance.invoicePaid)).toBeTruthy();
  expect(screen.getByText(/حلقة تعويضية/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.finance.recordFromInvoice })).toBeNull();
});

test('no invoices, and a failed load with nothing cached', async () => {
  mockApi.onRead(() => page([]));
  const first = await renderWithQuery(<InvoicesScreen />);
  expect(await screen.findByText(t.mobileFinance.invoices.empty)).toBeTruthy();
  await first.unmount();
  mockApi.onRead(() => Promise.reject(new Error('x')));
  await renderWithQuery(<InvoicesScreen />);
  expect(await screen.findByText(t.mobileFinance.loadFailed)).toBeTruthy();
});
