import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { APPROVED, PAID, PAYOUT } from '@/finance/shared/fixtures';
import { currentMonth, lastMonth, shiftMonth } from '@/finance/shared/month';
import { PayoutsScreen } from '@/finance/payouts/PayoutsScreen/PayoutsScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((p: string) => mockApiFetch(p)));
mockApi.onWrite(bySend((...a: unknown[]) => mockApiSend(...a)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('@/core/ui/form/ReceiptPicker', () => ({ ReceiptPicker: () => null }));

beforeEach(() => {
  jest.clearAllMocks();
  mockApiFetch.mockResolvedValue([PAYOUT, APPROVED, PAID]);
});

const open = async (name: string) => {
  await renderWithQuery(<PayoutsScreen />);
  await fireEvent.press(await screen.findByText(name));
};

test('opens on the month that ended, and shows each teacher with her state', async () => {
  await renderWithQuery(<PayoutsScreen />);
  expect(await screen.findByText('أبرار')).toBeTruthy();
  expect(mockApiFetch).toHaveBeenCalledWith(`/payouts?month=${lastMonth()}`);
  expect(screen.getByText(t.enums.payoutStatus.draft)).toBeTruthy();
  expect(screen.getByText(t.enums.payoutStatus.approved)).toBeTruthy();
  expect(screen.getByText(t.enums.payoutStatus.paid)).toBeTruthy();
});

test('the running month is one step on, where the next arrow stops', async () => {
  const next = () => screen.getByRole('button', { name: t.mobileFinance.month.next });
  await renderWithQuery(<PayoutsScreen />);
  await screen.findByText('أبرار');
  expect(next().props.accessibilityState.disabled).toBe(false);
  await fireEvent.press(next());
  await waitFor(() =>
    expect(mockApiFetch).toHaveBeenLastCalledWith(`/payouts?month=${currentMonth()}`),
  );
  expect(next().props.accessibilityState.disabled).toBe(true);
});

test('going back a month reads that month', async () => {
  await renderWithQuery(<PayoutsScreen />);
  await screen.findByText('أبرار');
  await fireEvent.press(screen.getByRole('button', { name: t.mobileFinance.month.prev }));
  const before = shiftMonth(lastMonth(), -1);
  await waitFor(() => expect(mockApiFetch).toHaveBeenLastCalledWith(`/payouts?month=${before}`));
});

test('an empty month says so, and names no button: this screen has none to calculate it', async () => {
  mockApiFetch.mockResolvedValue([]);
  await renderWithQuery(<PayoutsScreen />);
  expect(await screen.findByText(t.payouts.empty)).toBeTruthy();
  expect(screen.queryByText(t.payouts.generate, { exact: false })).toBeNull();
});

test('a failed first load offers a retry', async () => {
  mockApiFetch.mockRejectedValue(new Error('x'));
  await renderWithQuery(<PayoutsScreen />);
  expect(await screen.findByText(t.mobileFinance.loadFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
});

test('a draft asks once, then POSTs /approve and re-reads the month', async () => {
  mockApiSend.mockResolvedValue({ ...PAYOUT, status: 'approved' });
  await open('أبرار');
  await fireEvent.press(screen.getByRole('button', { name: t.payouts.approve }));
  expect(screen.getByText(/اعتماد مستحقات أبرار/)).toBeTruthy();
  mockApiFetch.mockResolvedValue([{ ...PAYOUT, status: 'approved' }]);
  await fireEvent.press(screen.getAllByRole('button', { name: t.payouts.approve })[0] as never);
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', '/payouts/p1/approve'));
  expect(await screen.findByText(t.mobileFinance.payouts.done.approve)).toBeTruthy();
  expect(await screen.findByRole('button', { name: t.finance.confirmPaid })).toBeTruthy();
});

test('a refusal from the server is shown and keeps the question open', async () => {
  mockApiSend.mockRejectedValue(
    Object.assign(
      new (jest.requireActual('@ab/mobile-kit/lib/http/api').ApiError)(409, {
        code: 'month_not_over',
      }),
    ),
  );
  await open('أبرار');
  await fireEvent.press(screen.getByRole('button', { name: t.payouts.approve }));
  await fireEvent.press(screen.getAllByRole('button', { name: t.payouts.approve })[0] as never);
  expect(await screen.findByText(t.payouts.error.month_not_over)).toBeTruthy();
});

test('reopen an approved month', async () => {
  mockApiSend.mockResolvedValue({ ...APPROVED, status: 'draft' });
  await open('سلمى');
  await fireEvent.press(screen.getByRole('button', { name: t.finance.reopen }));
  await fireEvent.press(screen.getAllByRole('button', { name: t.finance.reopen })[0] as never);
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', '/payouts/p2/reopen'));
});

test('cancelling a payment needs a reason of 3 letters and sends it', async () => {
  mockApiSend.mockResolvedValue({ ...PAID, status: 'approved' });
  await open('هدى');
  await fireEvent.press(screen.getByRole('button', { name: t.finance.unpay }));
  await fireEvent.press(screen.getAllByRole('button', { name: t.finance.unpay })[0] as never);
  expect(await screen.findByText(t.finance.reasonRequired)).toBeTruthy();
  expect(mockApiSend).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText(t.finance.reason), ' خطأ في المبلغ ');
  await fireEvent.press(screen.getAllByRole('button', { name: t.finance.unpay })[0] as never);
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenCalledWith('POST', '/payouts/p3/unpay', {
      reason: 'خطأ في المبلغ',
    }),
  );
});
