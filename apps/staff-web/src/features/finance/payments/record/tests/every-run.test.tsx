import { type FormLine, holdsInEveryRun, type Told } from '@ab/testing/money-runs';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { REMEMBERED_MS } from '@ab/client-core/money-save';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const sent = z.looseObject({ clientRequestId: z.uuid(), amount: z.number() });
const PACKAGE = { ...WEEKLY, price: 10_000 };
const [earlierStart = ''] = t.payments.bookedEarlier.split('{amount}');
const pass = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

/** The payment window over its package; it opens only from a balance that is current. */
function paymentWindow(line: FormLine) {
  cleanup();
  mockApi.reset();
  const client = appClient();
  const told: Told[] = [];
  const shown = { earlier: false };
  mockApi.onWrite(async ({ body }) => {
    const { clientRequestId, amount } = sent.parse(body);
    const answer = await line.send(clientRequestId, amount);
    return { ...PAYMENT, subscription_id: PACKAGE.id, ...answer };
  });
  mockApi.onRead(async () => ({ items: [{ ...PACKAGE, paid: await line.read() }] }));
  // By selector: a role is looked up anew at each step, and that takes most of the time of a run.
  const field = () =>
    document.querySelector<HTMLInputElement>('[role="dialog"] input[inputmode="decimal"]');
  const button = () =>
    document.querySelector<HTMLButtonElement>('[role="dialog"] button[type="submit"]');
  const words = () => document.querySelector('[role="dialog"] form')?.textContent ?? '';
  let leave = () => undefined as unknown;
  return {
    open: async () => {
      if (!line.isFresh()) return false;
      const onSaved = () => told.push({ said: 'recorded' });
      const sub = { ...PACKAGE, paid: line.paid() };
      const { unmount } = render(
        <QueryClientProvider client={client}>
          <RecordPaymentDialog subscription={sub} onClose={vi.fn()} onSaved={onSaved} />
        </QueryClientProvider>,
      );
      leave = unmount;
      shown.earlier = false;
      await pass(1);
      return true;
    },
    close: async () => void leave(),
    enter: async (amount: number) => {
      const input = field() ?? expect.fail('no amount to enter');
      if (input.matches(':disabled') || input.value === String(amount)) return;
      fireEvent.change(input, { target: { value: String(amount) } });
    },
    press: () => button()?.click(),
    settle: async () => {
      await pass(1);
      await pass(1);
      const earlier = words().includes(earlierStart);
      if (earlier && !shown.earlier) told.push({ said: 'earlier' });
      shown.earlier = earlier;
    },
    anHour: () => pass(REMEMBERED_MS + 1),
    told: () => told.splice(0),
  };
}

it('one wish is booked once, and the window says only what the server holds', async () => {
  await holdsInEveryRun(paymentWindow, { runs: 40 });
}, 120_000);
