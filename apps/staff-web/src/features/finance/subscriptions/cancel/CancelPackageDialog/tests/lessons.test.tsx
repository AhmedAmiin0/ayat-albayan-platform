import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiFetch,
  apiSend,
}));

const STUDENT = { id: 'stu-1', name: 'سهيلة', code: 'AB-0183' };
const FRESH = {
  ...WEEKLY,
  balance: { ...WEEKLY.balance, lessons_used: 0, remaining: WEEKLY.lessons_total },
};
const words = t.subscriptions.cancel;
const eight = words.lessons.replace('{n}', '8');

function renderCard(lessons: number) {
  apiFetch.mockImplementation(async (path: string) =>
    path.startsWith('/sales/packages/')
      ? { subscriptionId: WEEKLY.id, block: null, lessons }
      : balanceOf([FRESH]),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BalanceCard student={STUDENT} />
    </QueryClientProvider>,
  );
}

async function openDialog() {
  fireEvent.click(await screen.findByRole('button', { name: words.action }));
  return screen.findByRole('dialog');
}

/** The confirm waits for the booked-lessons check: click it once it is enabled. */
async function clickConfirm(button: HTMLElement) {
  await vi.waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(button);
}

describe('CancelPackageDialog: booked lessons that go with the package', () => {
  beforeEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('states how many booked lessons are cancelled with it', async () => {
    renderCard(8);
    const dialog = await openDialog();
    expect((await within(dialog).findByText(eight)).textContent).toBe(eight);
  });

  it('says nothing about lessons when none are booked', async () => {
    renderCard(0);
    const dialog = await openDialog();
    await vi.waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith(`/sales/packages/${WEEKLY.id}/cancel`),
    );
    expect(dialog.textContent).not.toContain(words.lessons.replace('{n}', '0'));
    expect(within(dialog).queryByText(eight)).toBeNull();
  });

  it('the done message carries the count the API answered', async () => {
    renderCard(8);
    const dialog = await openDialog();
    apiSend.mockResolvedValue({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 8 });
    await clickConfirm(within(dialog).getByRole('button', { name: words.confirm }));
    expect(await screen.findByText(words.doneLessons.replace('{n}', '8'))).toBeTruthy();
  });

  it('a cancel with no booked lessons keeps the plain done message', async () => {
    renderCard(0);
    const dialog = await openDialog();
    apiSend.mockResolvedValue({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 0 });
    await clickConfirm(within(dialog).getByRole('button', { name: words.confirm }));
    expect(await screen.findByText(words.done)).toBeTruthy();
  });

  it('the confirm stays disabled while the check is pending, then sends the count the person saw', async () => {
    let answer: (v: unknown) => void = () => undefined;
    apiFetch.mockImplementation((path: string) =>
      path.startsWith('/sales/packages/')
        ? new Promise((resolve) => (answer = resolve))
        : Promise.resolve(balanceOf([FRESH])),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <BalanceCard student={STUDENT} />
      </QueryClientProvider>,
    );
    const dialog = await openDialog();
    const confirm = within(dialog).getByRole('button', { name: words.confirm });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    answer({ subscriptionId: WEEKLY.id, block: null, lessons: 8 });
    await vi.waitFor(() => expect((confirm as HTMLButtonElement).disabled).toBe(false));
    apiSend.mockResolvedValue({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 8 });
    fireEvent.click(confirm);
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', `/subscriptions/${WEEKLY.id}/cancel`, {
        lessons: 8,
      }),
    );
  });

  it('a failed check releases the confirm and sends no count', async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path.startsWith('/sales/packages/')) throw new ApiError(500, {});
      return balanceOf([FRESH]);
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <BalanceCard student={STUDENT} />
      </QueryClientProvider>,
    );
    const dialog = await openDialog();
    apiSend.mockResolvedValue({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 0 });
    const confirm = within(dialog).getByRole('button', { name: words.confirm });
    await vi.waitFor(() => expect((confirm as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(confirm);
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', `/subscriptions/${WEEKLY.id}/cancel`, {}),
    );
  });

  it('a 409 has_lessons reads the check again: the new count and «changed», not «cannot»', async () => {
    renderCard(8);
    const dialog = await openDialog();
    await within(dialog).findByText(eight);
    apiFetch.mockImplementation(async (path: string) =>
      path.startsWith('/sales/packages/')
        ? { subscriptionId: WEEKLY.id, block: null, lessons: 9 }
        : balanceOf([FRESH]),
    );
    apiSend.mockRejectedValue(new ApiError(409, { code: 'has_lessons' }));
    await clickConfirm(within(dialog).getByRole('button', { name: words.confirm }));
    expect(await within(dialog).findByText(words.lessons.replace('{n}', '9'))).toBeTruthy();
    expect(within(dialog).getByText(words.lessonsChanged)).toBeTruthy();
    expect(within(dialog).queryByText(words.errors.has_lessons)).toBeNull();
  });
});
