import { counted } from '@ab/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { mockCall } from '@ab/testing/mock-call';

// Confirm with an optional reason.

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = { id: 'stu-1', name: 'سهيلة', code: 'AB-0183' };
// A package made by mistake: nothing paid and no lesson used (WEEKLY has used 2).
const FRESH = {
  ...WEEKLY,
  balance: { ...WEEKLY.balance, lessons_used: 0, remaining: WEEKLY.lessons_total },
};

function renderCard(view = balanceOf([FRESH])) {
  mockApi.onRead(() => view);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BalanceCard student={STUDENT} />
    </QueryClientProvider>,
  );
}

async function openDialog() {
  fireEvent.click(await screen.findByRole('button', { name: t.subscriptions.cancel.action }));
  return screen.findByRole('dialog');
}

/** The confirm waits for the booked-lessons check: click it once it is enabled. */
async function clickConfirm(button: HTMLElement) {
  await vi.waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(button);
}

describe('CancelPackageDialog from the BalanceCard', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('nothing paid: «إلغاء الباقة» → confirm with the reason → POST /subscriptions/:id/cancel, then «أُلغيت الباقة»', async () => {
    renderCard();
    const dialog = await openDialog();
    expect(dialog.textContent).toContain(t.subscriptions.cancel.body);
    fireEvent.change(within(dialog).getByLabelText(t.subscriptions.cancel.reason), {
      target: { value: '  أُنشئت بالخطأ ' },
    });
    mockApi.onWrite(() => ({ ...WEEKLY, status: 'cancelled', cancelled_lessons: 0 }));
    await clickConfirm(
      within(dialog).getByRole('button', { name: t.subscriptions.cancel.confirm }),
    );
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: `/subscriptions/${WEEKLY.id}/cancel`,
        body: {
          reason: 'أُنشئت بالخطأ',
        },
      }),
    );
    expect(await screen.findByText(t.subscriptions.cancel.done)).toBeTruthy();
  });

  it('no reason sends an empty body; a 409 has_lessons reads in Arabic and the dialog stays', async () => {
    renderCard();
    const dialog = await openDialog();
    mockApi.onRead(({ path }) =>
      path.startsWith('/sales/packages/')
        ? { subscriptionId: WEEKLY.id, block: 'has_lessons', lessons: 0 }
        : balanceOf([FRESH]),
    );
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'has_lessons' })));
    await clickConfirm(
      within(dialog).getByRole('button', { name: t.subscriptions.cancel.confirm }),
    );
    expect(await within(dialog).findByText(t.subscriptions.cancel.errors.has_lessons)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/subscriptions/${WEEKLY.id}/cancel`,
      body: {},
    });
  });

  it('a 409 has_lessons whose check cannot be read again keeps the refusal', async () => {
    renderCard();
    mockApi.onRead(({ path }) =>
      path.startsWith('/sales/packages/')
        ? { subscriptionId: WEEKLY.id, block: null, lessons: 8 }
        : balanceOf([FRESH]),
    );
    const dialog = await openDialog();
    await within(dialog).findByText(counted(t.subscriptions.cancel.lessons, 8));
    mockApi.onRead(async ({ path }) => {
      if (path.startsWith('/sales/packages/')) throw new ApiError(500, {});
      return balanceOf([FRESH]);
    });
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'has_lessons' })));
    await clickConfirm(within(dialog).getByRole('button', { name: t.subscriptions.cancel.confirm }));
    expect(await within(dialog).findByText(t.subscriptions.cancel.errors.has_lessons)).toBeTruthy();
    expect(within(dialog).queryByText(t.subscriptions.cancel.lessonsChanged)).toBeNull();
  });

  it('a package with money paid offers no cancel', async () => {
    renderCard(balanceOf([{ ...FRESH, paid: 50 }]));
    expect(await screen.findByRole('button', { name: t.payments.record })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.subscriptions.cancel.action })).toBeNull();
  });

  it('a package that already used lessons (FIFO, any rule) offers no cancel', async () => {
    renderCard(balanceOf([WEEKLY]));
    expect(await screen.findByRole('button', { name: t.payments.record })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.subscriptions.cancel.action })).toBeNull();
  });

  it('«رجوع» closes without cancelling', async () => {
    renderCard();
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.back }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(mockApi.writes()).toHaveLength(0);
  });
});
