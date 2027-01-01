import type { PaymentKind } from '@ab/catalog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient, paymentsServer } from '@/features/finance/subscriptions/payments-fixture';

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

type Answer = (request: { body?: unknown }) => unknown;
const lose: Answer = () => Promise.reject(new TypeError('no answer'));
const book: Answer = ({ body }) => ({ ...PAYMENT, amount: sentBody.parse(body).amount });

/** The window is opened, saved and left once the answer to it, or none, has come. */
async function record(client: QueryClient, kind: PaymentKind, answer: Answer) {
  mockApi.onWrite(answer);
  const onSaved = vi.fn();
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <RecordPaymentDialog subscription={PARTLY} kind={kind} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: PRESS[kind] }));
  await vi.waitFor(() =>
    expect(onSaved.mock.calls.length + screen.queryAllByRole('alert').length).toBe(1),
  );
  unmount();
  return onSaved.mock.calls.length > 0;
}

describe.each<[PaymentKind, PaymentKind]>([
  ['payment', 'refund'],
  ['refund', 'payment'],
])('a lost %s taken back by a %s', (kind, back) => {
  it.each([
    ['answered', book, true],
    ['lost too', lose, false],
  ])('that is %s: the next one is a booking of its own', async (_fate, answer, saved) => {
    const client = new QueryClient();
    expect(await record(client, kind, lose)).toBe(false);
    expect(await record(client, back, answer)).toBe(saved);
    expect(await record(client, kind, book)).toBe(true);
    expect(new Set(sent().map(({ clientRequestId }) => clientRequestId)).size).toBe(3);
  });
});

/** The sum is then what it was before the lost one, so it is no proof of anything. */
describe.each<PaymentKind>(['payment', 'refund'])('a lost %s taken back elsewhere', (kind) => {
  it('the next equal one is not called recorded; it is named, and then booked', async () => {
    const [client, server] = [appClient(), paymentsServer()];
    await record(client, kind, ({ body }) => {
      server.book(body);
      throw new TypeError('no answer');
    });
    mockApi.onWrite(({ body }) => server.book(body));
    const onSaved = vi.fn();
    render(
      <QueryClientProvider client={client}>
        <RecordPaymentDialog
          subscription={PARTLY}
          kind={kind}
          onClose={vi.fn()}
          onSaved={onSaved}
        />
      </QueryClientProvider>,
    );
    const dialog = within(screen.getByRole('dialog'));
    const press = () => fireEvent.click(dialog.getByRole('button', { name: PRESS[kind] }));
    const amount = dialog.getByLabelText<HTMLInputElement>(new RegExp(t.payments.amount));
    const { value } = amount;
    press();
    expect((await dialog.findByRole('alert')).textContent).toContain(value);
    expect([onSaved.mock.calls.length, amount.value]).toEqual([0, '']);
    fireEvent.change(amount, { target: { value } });
    press();
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(server.booked()).toEqual([`sub-1: ${value}`, `sub-1: ${value}`]);
  });
});
