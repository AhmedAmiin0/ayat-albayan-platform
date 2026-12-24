import { STUDENT_STATUSES, type StudentStatus } from '@ab/catalog';
import { PRICE_TABLE_V1, quote, type SubscriptionView } from '@ab/money';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { RenewSubscriptionButton } from './RenewSubscriptionButton';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const LAST = {
  ...WEEKLY,
  duration: 60 as const,
  price_source: {
    ...quote({
      tier: 'premium',
      duration: 60,
      country: 'AE',
      students: 1,
      discount: 10,
      table: PRICE_TABLE_V1,
    }),
    fx: null,
  },
};

function renderButton(status: StudentStatus, last: SubscriptionView = LAST) {
  routeFetch(apiFetch, [['/students/stu-1/balance', balanceOf([last])]]);
  apiSend.mockResolvedValue(LAST.price_source);
  renderWithClient(
    <RenewSubscriptionButton student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183', status }} />,
  );
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('«جدّد الاشتراك» on the student profile (owner 2026-10-15)', () => {
  it.each(['pending_renewal', 'expired'] as const)('%s: shown', async (status) => {
    renderButton(status);
    expect(await screen.findByRole('button', { name: t.students.renew })).toBeTruthy();
  });

  // The admin renews ANY time once the student has a package.
  const others = STUDENT_STATUSES.filter((s) => s !== 'pending_renewal' && s !== 'expired');
  it.each(others)('%s with a package: shown once the balance answers', async (status) => {
    renderButton(status);
    expect(await screen.findByRole('button', { name: t.students.renew })).toBeTruthy();
  });

  it('no package at all and not package-ended: hidden', async () => {
    routeFetch(apiFetch, [['/students/stu-1/balance', balanceOf([])]]);
    renderWithClient(
      <RenewSubscriptionButton
        student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183', status: 'active' }}
      />,
    );
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: t.students.renew })).toBeNull();
  });

  it('opens «اشتراك جديد» for this student, prefilled from the last package', async () => {
    renderButton('expired');
    const button = await screen.findByRole('button', { name: t.students.renew });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    const dialog = screen.getByRole('dialog', { name: t.subscriptions.new });
    expect(within(dialog).getByText('سهيلة')).toBeTruthy();
    expect(within(dialog).getByLabelText(t.subscriptions.package)).toHaveProperty(
      'value',
      'premium',
    );
    expect(within(dialog).getByLabelText(t.subscriptions.duration)).toHaveProperty('value', '60');
    expect(within(dialog).getByLabelText(t.subscriptions.discount)).toHaveProperty('value', '10');
    expect(within(dialog).getByLabelText(t.subscriptions.country)).toHaveProperty('value', 'AE');
    expect(within(dialog).queryByRole('button', { name: t.common.edit })).toBeNull();
  });

  it('a last package of 40 minutes: no length chosen, no price asked and saving closed until one is', async () => {
    const later = { ...LAST, duration: 40, price_source: { ...LAST.price_source, duration: 40 } };
    renderButton('expired', later);
    const button = await screen.findByRole('button', { name: t.students.renew });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    const dialog = within(screen.getByRole('dialog', { name: t.subscriptions.new }));
    const save = dialog.getByRole('button', { name: t.common.save });
    expect(dialog.getByLabelText(t.subscriptions.package)).toHaveProperty('value', 'premium');
    expect(dialog.getByLabelText(t.subscriptions.duration)).toHaveProperty('value', '');
    expect(dialog.queryByText(t.subscriptions.price)).toBeNull();
    expect(save).toHaveProperty('disabled', true);
    expect(apiSend).not.toHaveBeenCalled();
    fireEvent.change(dialog.getByLabelText(t.subscriptions.duration), { target: { value: '45' } });
    expect(save).toHaveProperty('disabled', false);
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', '/subscriptions/quote', {
        studentId: 'stu-1',
        pricing: { tier: 'premium', duration: 45, discount: 10, country: 'AE' },
      }),
    );
  });
});
