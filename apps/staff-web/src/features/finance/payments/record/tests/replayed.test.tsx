import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PaymentKind } from '@ab/catalog';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { moneyText } from '@/features/finance/subscriptions';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PRESS: Record<PaymentKind, string> = {
  payment: t.payments.record,
  refund: t.finance.refund,
};

/** What is said of a booked 40 when 40 is what was entered. */
const SAME: Record<PaymentKind, string> = {
  payment: t.payments.bookedSame,
  refund: t.finance.refundedSame,
};
const sameOf = (kind: PaymentKind) =>
  SAME[kind].split('. ')[0]?.replace('{amount}', moneyText(40, 'SAR')) ?? 'none';

/** The window on a package with `paid`; 40 is entered and pressed. */
function pressForty(client: ReturnType<typeof appClient>, kind: PaymentKind, paid: number) {
  const [onSaved, sub] = [vi.fn(), { ...WEEKLY, paid }];
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <RecordPaymentDialog subscription={sub} kind={kind} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const amount = dialog.getByLabelText(new RegExp(t.payments.amount));
  fireEvent.change(amount, { target: { value: '40' } });
  fireEvent.click(dialog.getByRole('button', { name: PRESS[kind] }));
  const alert = () => dialog.findByRole('alert');
  return { alert, onSaved, dialog, close: unmount };
}

describe.each<PaymentKind>(['payment', 'refund'])('a lost %s, its window opened again', (kind) => {
  let server = paymentsServer();
  beforeEach(() => {
    mockApi.reset();
    server = paymentsServer();
  });

  /** The first press ends without an answer; the second is made on a sum that has moved. */
  async function pressedTwice(arrived: boolean) {
    const client = appClient();
    mockApi.onWrite(({ body }) => {
      if (arrived) server.book(body);
      throw new TypeError('no answer');
    });
    const first = pressForty(client, kind, 50);
    await first.alert();
    first.close();
    mockApi.onWrite(({ body }) => server.book(body));
    return pressForty(client, kind, 70);
  }

  it('never arrived, a colleague paid meanwhile: this press is the one recorded', async () => {
    const { onSaved } = await pressedTwice(false);
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(server.booked()).toEqual(['sub-1: 40']);
  });

  it('was booked, then its day is corrected: it is named, as what is entered now is not booked', async () => {
    mockApi.onWrite(({ body }) => {
      server.book(body);
      throw new TypeError('no answer');
    });
    const { alert, onSaved, dialog } = pressForty(appClient(), kind, 50);
    await alert();
    fireEvent.change(dialog.getByLabelText(new RegExp(t.payments.paidAt)), {
      target: { value: '2026-09-20' },
    });
    mockApi.onWrite(({ body }) => server.book(body));
    fireEvent.click(dialog.getByRole('button', { name: PRESS[kind] }));
    await vi.waitFor(async () => expect((await alert()).textContent).toContain(sameOf(kind)));
    expect(onSaved).not.toHaveBeenCalled();
    expect(server.booked()).toEqual(['sub-1: 40']);
  });

  it('was booked: the window names it and stays', async () => {
    const { alert, onSaved } = await pressedTwice(true);
    expect((await alert()).textContent).toContain(sameOf(kind));
    expect(onSaved).not.toHaveBeenCalled();
    expect(server.booked()).toEqual(['sub-1: 40']);
  });
});
