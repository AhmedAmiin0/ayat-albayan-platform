import { DEFAULT_RENEWAL_PRICING } from '@ab/money';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { answer } from '@/features/sales/sales-money/payment-link/link.fixture';
import { OPEN_SUB, SALES_QUOTE, student } from '@/features/sales/sales-money/sales-money-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { SalesSubscribeStep } from './SalesSubscribeStep';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => false }),
}));

const renewal = { ...DEFAULT_RENEWAL_PRICING, duration: null };
const students = [student({ renew_due: true, renewal })];
const props = { onClose: vi.fn(), onSaved: vi.fn(), onLinked: vi.fn(), renew: true, students };
const opened = () => within(screen.getByRole('dialog', { name: t.students.renew }));
const lengthOf = (dialog: ReturnType<typeof opened>) =>
  dialog.getByRole('combobox', { name: t.subscriptions.duration });

describe('a renewal of a package whose length is not sold', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    vi.unstubAllEnvs();
  });

  it('has no length chosen, asks no price and cannot be saved until one is', async () => {
    routeFetch(apiFetch, [['/settings', {}]]);
    apiSend.mockResolvedValue(SALES_QUOTE);
    renderWithClient(<SalesSubscribeStep {...props} />);
    const dialog = opened();
    const save = dialog.getByRole('button', { name: t.salesMoney.saveSubscription });
    const length = lengthOf(dialog);
    expect(length).toHaveProperty('value', '');
    expect(dialog.queryByText(t.salesMoney.price)).toBeNull();
    expect(save).toHaveProperty('disabled', true);
    expect(apiSend).not.toHaveBeenCalled();
    fireEvent.change(length, { target: { value: '60' } });
    expect(save).toHaveProperty('disabled', false);
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', '/sales/subscriptions/quote', {
        studentId: OPEN_SUB.student.id,
        pricing: { tier: 'standard', duration: 60, discount: 0 },
      }),
    );
  });

  it('paid online: no link is priced or made until one is', async () => {
    vi.stubEnv('VITE_FEATURE_STRIPE', '1');
    routeFetch(apiFetch, [
      ['/stripe/feature', { stripe: true }],
      ['/settings', {}],
    ]);
    answer(apiSend);
    renderWithClient(<SalesSubscribeStep {...props} />);
    const dialog = opened();
    fireEvent.click(await dialog.findByRole('button', { name: t.salesMoney.payOnline }));
    const make = dialog.getByRole('button', { name: t.paymentLinks.create });
    expect(make).toHaveProperty('disabled', true);
    expect(apiSend).not.toHaveBeenCalled();
    fireEvent.change(lengthOf(dialog), { target: { value: '60' } });
    await vi.waitFor(() => expect(make).toHaveProperty('disabled', false));
    expect(apiSend).toHaveBeenCalledWith('POST', '/sales/payment-links/quote', {
      studentId: OPEN_SUB.student.id,
      pricing: { tier: 'standard', duration: 60, discount: 0 },
    });
  });
});
