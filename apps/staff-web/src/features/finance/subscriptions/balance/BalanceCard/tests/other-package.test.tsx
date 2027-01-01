import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { signedIn } from '@/test/signed-in';

// A package's dialog is open, its answer is lost, and the balance is read again meanwhile: another
// package is the current one by now, and the second press must still be about the first.
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const UNUSED = { ...WEEKLY, balance: { ...WEEKLY.balance, lessons_used: 0, remaining: 4 } };
const MISTAKE = { ...UNUSED, id: 'sub-mistake' };
const REAL = { ...UNUSED, id: 'sub-real' };
const OPENED_FOR = 'sub-mistake';
const balance = { now: balanceOf([REAL, MISTAKE]) };
const reads = (path: string): unknown => {
  if (path.endsWith('/balance')) return balance.now;
  if (path.endsWith('/lessons-used-before'))
    return { subscription_id: OPENED_FOR, lessons_used_before: 0, max: 3, blocked: null };
  return { subscriptionId: OPENED_FOR, block: null, lessons: 0 };
};
const written = () => mockApi.writes().map((w) => w.path);

/** «button» opens the dialog; its first save is lost, and `REAL` is the current one after it. */
async function openAndLose(button: string) {
  const client = signedIn('subscriptions.edit_terms');
  render(
    <QueryClientProvider client={client}>
      <BalanceCard student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: button }));
  const dialog = within(await screen.findByRole('dialog'));
  mockApi.onWrite(() => {
    throw new ApiError(0, null);
  });
  const readAgain = async () => {
    await waitFor(() => expect(written()).toHaveLength(1));
    balance.now = balanceOf([REAL]);
    await act(async () => {
      await client.refetchQueries();
      await new Promise((drawn) => setTimeout(drawn, 0));
    });
  };
  return { dialog, readAgain };
}

describe('BalanceCard: another package becomes the current one under an open dialog', () => {
  beforeEach(() => {
    mockApi.reset();
    balance.now = balanceOf([REAL, MISTAKE]);
    mockApi.onRead(({ path }) => reads(path));
  });

  it('a cancel goes out twice for the package it was opened for', async () => {
    const c = t.subscriptions.cancel;
    const { dialog, readAgain } = await openAndLose(c.action);
    fireEvent.change(dialog.getByLabelText(c.reason), { target: { value: 'سُجّلت خطأً' } });
    const confirm = () => dialog.getByRole<HTMLButtonElement>('button', { name: c.confirm });
    await waitFor(() => expect(confirm().disabled).toBe(false));
    fireEvent.click(confirm());
    await readAgain();
    expect(screen.getByDisplayValue('سُجّلت خطأً')).toBeTruthy();
    fireEvent.click(confirm());
    await waitFor(() => expect(written()).toHaveLength(2));
    const path = `/subscriptions/${OPENED_FOR}/cancel`;
    expect(written()).toEqual([path, path]);
  });

  it('a start date goes out twice for the package it was opened for', async () => {
    const e = t.salesMoney.startDateEdit;
    const { dialog, readAgain } = await openAndLose(e.action);
    fireEvent.change(dialog.getByLabelText(e.label), { target: { value: '2026-09-28' } });
    fireEvent.click(dialog.getByRole('button', { name: e.save }));
    await readAgain();
    expect(screen.getByDisplayValue('2026-09-28')).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: e.save }));
    await waitFor(() => expect(written()).toHaveLength(2));
    const path = `/subscriptions/${OPENED_FOR}/start-date`;
    expect(written()).toEqual([path, path]);
  });

  it('the lessons used before go out twice for the package they were opened for', async () => {
    const e = t.salesMoney.usedBeforeEdit;
    const { dialog, readAgain } = await openAndLose(e.action);
    fireEvent.click(await dialog.findByRole('button', { name: t.salesMoney.usedBeforeMore }));
    fireEvent.click(dialog.getByRole('button', { name: e.save }));
    await readAgain();
    fireEvent.click(dialog.getByRole('button', { name: e.save }));
    await waitFor(() => expect(written()).toHaveLength(2));
    const same = {
      path: `/subscriptions/${OPENED_FOR}/lessons-used-before`,
      body: { lessonsUsedBefore: 1 },
    };
    expect(mockApi.writes()).toMatchObject([same, same]);
  });
});
