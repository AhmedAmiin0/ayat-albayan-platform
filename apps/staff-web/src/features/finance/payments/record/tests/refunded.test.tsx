import type { PaymentKind } from '@ab/catalog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset());

const PRESS: Record<PaymentKind, string> = {
  payment: t.payments.record,
  refund: t.finance.refund,
};
/** A part of it is paid: there is something to pay and something to give back. */
const PARTLY = { ...WEEKLY, paid: 45 };
const sentBody = z.looseObject({ clientRequestId: z.uuid(), amount: z.number() });
const sent = () => mockApi.writes().map(({ body }) => sentBody.parse(body));

it.each<[PaymentKind, PaymentKind]>([
  ['payment', 'refund'],
  ['refund', 'payment'],
])('a lost %s taken back by a %s: the next one is a booking of its own', async (kind, back) => {
  const client = new QueryClient();
  const lose = () => Promise.reject(new TypeError('no answer'));
  const book = ({ body }: { body?: unknown }) => ({
    ...PAYMENT,
    amount: sentBody.parse(body).amount,
  });
  const record = (what: PaymentKind, answer: typeof book | typeof lose) => {
    mockApi.onWrite(answer);
    const onSaved = vi.fn();
    const { unmount } = render(
      <QueryClientProvider client={client}>
        <RecordPaymentDialog
          subscription={PARTLY}
          kind={what}
          onClose={vi.fn()}
          onSaved={onSaved}
        />
      </QueryClientProvider>,
    );
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: PRESS[what] }));
    return { onSaved, unmount };
  };
  const lost = record(kind, lose);
  await screen.findByRole('alert');
  lost.unmount();
  const taken = record(back, book);
  await vi.waitFor(() => expect(taken.onSaved).toHaveBeenCalledOnce());
  taken.unmount();
  record(kind, book);
  await vi.waitFor(() => expect(sent()).toHaveLength(3));
  expect(new Set(sent().map(({ clientRequestId }) => clientRequestId)).size).toBe(3);
});
