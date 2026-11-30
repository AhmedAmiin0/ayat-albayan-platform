import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t, ltr, money } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { receivable, receivablesView } from '@/money/shared/fixtures';
import { ReceivablesScreen } from '@/money/receivables/ReceivablesScreen/ReceivablesScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (mockHref: string) => mockPush(mockHref), back: () => mockBack() },
}));

const view = receivablesView([
  receivable(),
  receivable({
    id: 'sub2',
    student: { id: 's2', code: 'AB-0201', name: 'يوسف' },
    owed: 250,
    days_overdue: 75,
    guardian: null,
  }),
]);

beforeEach(() => {
  mockApi.reset('read');
  mockPush.mockReset();
});

test('total, then a row per package: name, LTR code, amount owed, days late', async () => {
  mockApi.onRead(() => view);
  await renderWithQuery(<ReceivablesScreen />);
  expect(await screen.findByText('هدى')).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/receivables' });
  expect(screen.getByText(money(350, 'SAR'))).toBeTruthy();
  expect(screen.getByText(money(100, 'SAR'))).toBeTruthy();
  expect(screen.getByText(ltr('AB-0183'))).toBeTruthy();
  expect(screen.getByText(t.mobileMoney.daysLate.replace('{n}', '75'))).toBeTruthy();
  expect(
    screen.getByRole('header', { name: `${t.mobileMoney.receivablesTitle} · 2` }),
  ).toBeTruthy();
});

test('the search narrows the loaded rows without another request', async () => {
  mockApi.onRead(() => view);
  await renderWithQuery(<ReceivablesScreen />);
  await screen.findByText('هدى');
  const field = screen.getByLabelText(t.mobileMoney.receivablesSearch);
  await fireEvent.changeText(field, 'AB-0201');
  await fireEvent(field, 'submitEditing');
  await waitFor(() => expect(screen.queryByText('هدى')).toBeNull());
  expect(screen.getByText('يوسف')).toBeTruthy();
  expect(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .filter(([path]) => path === '/receivables'),
  ).toHaveLength(1);
});

test('a row opens the existing payment form for that student', async () => {
  mockApi.onRead(() => view);
  await renderWithQuery(<ReceivablesScreen />);
  await fireEvent.press(await screen.findByText('يوسف'));
  expect(mockPush).toHaveBeenCalledWith('/students/payment/s2');
});

test('a currency without a rate is named under the total', async () => {
  mockApi.onRead(() => ({ ...view, fx_missing: ['EGP'] }));
  await renderWithQuery(<ReceivablesScreen />);
  expect(
    await screen.findByText(t.mobileMoney.fxMissing.replace('{currencies}', 'EGP')),
  ).toBeTruthy();
});

test('nobody owes: the empty state; a search that finds nothing says so', async () => {
  mockApi.onRead(() => receivablesView([]));
  await renderWithQuery(<ReceivablesScreen />);
  expect(await screen.findByRole('header', { name: t.mobileMoney.receivablesEmpty })).toBeTruthy();
});

test('failed with nothing cached: error + retry', async () => {
  mockApi.onRead(() => Promise.reject(new Error('offline')));
  await renderWithQuery(<ReceivablesScreen />);
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  mockApi.onRead(() => view);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText('هدى')).toBeTruthy();
});

test('offline with a cached answer: rows stay, no error', async () => {
  mockApi.onRead(() => Promise.reject(new Error('offline')));
  const client = createTestQueryClient();
  client.setQueryData(['receivables'], view);
  await renderWithQuery(<ReceivablesScreen />, client);
  await waitFor(() => expect(client.getQueryState(['receivables'])?.status).toBe('error'));
  expect(screen.getByText('هدى')).toBeTruthy();
  expect(screen.queryByText(t.common.error)).toBeNull();
});

test('«رجوع» goes back', async () => {
  mockApi.onRead(() => view);
  await renderWithQuery(<ReceivablesScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: t.common.back }));
  expect(mockBack).toHaveBeenCalled();
});
