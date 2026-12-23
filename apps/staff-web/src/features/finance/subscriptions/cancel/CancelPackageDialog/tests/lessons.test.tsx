import { counted } from '@ab/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = { id: 'stu-1', name: 'سهيلة', code: 'AB-0183' };
const FRESH = {
  ...WEEKLY,
  balance: { ...WEEKLY.balance, lessons_used: 0, remaining: WEEKLY.lessons_total },
};
const words = t.subscriptions.cancel;
const eight = counted(words.lessons, 8);
const cancelSent = (body: object) =>
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: `/subscriptions/${WEEKLY.id}/cancel`,
    body,
  });

function renderCard(lessons: number) {
  mockApi.onRead(async ({ path }) =>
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
    mockApi.reset('read');
    mockApi.reset('write');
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
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: `/sales/packages/${WEEKLY.id}/cancel`,
      }),
    );
    expect(dialog.textContent).not.toContain(counted(words.lessons, 0));
    expect(within(dialog).queryByText(eight)).toBeNull();
  });

  it('the done message carries the count the API answered', async () => {
    renderCard(8);
    const dialog = await openDialog();
    mockApi.onWrite(() => ({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 8 }));
    await clickConfirm(within(dialog).getByRole('button', { name: words.confirm }));
    expect(await screen.findByText(counted(words.doneLessons, 8))).toBeTruthy();
  });

  it('a cancel with no booked lessons keeps the plain done message', async () => {
    renderCard(0);
    const dialog = await openDialog();
    mockApi.onWrite(() => ({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 0 }));
    await clickConfirm(within(dialog).getByRole('button', { name: words.confirm }));
    expect(await screen.findByText(words.done)).toBeTruthy();
  });

  it('the confirm stays disabled while the check is pending, then sends the count the person saw', async () => {
    let answer: (v: unknown) => void = () => undefined;
    mockApi.onRead(({ path }) =>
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
    mockApi.onWrite(() => ({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 8 }));
    fireEvent.click(confirm);
    await vi.waitFor(() => cancelSent({ lessons: 8 }));
  });

  it('a failed check releases the confirm and sends no count', async () => {
    mockApi.onRead(async ({ path }) => {
      if (path.startsWith('/sales/packages/')) throw new ApiError(500, {});
      return balanceOf([FRESH]);
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <BalanceCard student={STUDENT} />
      </QueryClientProvider>,
    );
    const dialog = await openDialog();
    mockApi.onWrite(() => ({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 0 }));
    const confirm = within(dialog).getByRole('button', { name: words.confirm });
    await vi.waitFor(() => expect((confirm as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(confirm);
    await vi.waitFor(() => cancelSent({}));
  });

  it('a 409 has_lessons reads the check again: the new count and «changed», not «cannot»', async () => {
    renderCard(8);
    const dialog = await openDialog();
    await within(dialog).findByText(eight);
    mockApi.onRead(async ({ path }) =>
      path.startsWith('/sales/packages/')
        ? { subscriptionId: WEEKLY.id, block: null, lessons: 9 }
        : balanceOf([FRESH]),
    );
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'has_lessons' })));
    await clickConfirm(within(dialog).getByRole('button', { name: words.confirm }));
    expect(await within(dialog).findByText(counted(words.lessons, 9))).toBeTruthy();
    expect(within(dialog).getByText(words.lessonsChanged)).toBeTruthy();
    expect(within(dialog).queryByText(words.errors.has_lessons)).toBeNull();
  });
});
