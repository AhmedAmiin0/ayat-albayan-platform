import { act, renderHook, waitFor } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import type { PaymentView, SubscriptionView } from '@ab/money';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { OLD_SUB_ID, payment, STUDENT, SUB_ID, subscription } from '@/payments/fixtures';
import type { PaymentInput } from '@/payments/lib/optimistic';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useRecordPayment } from '@/payments/hooks/record-payment';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockUpload = jest.fn();
jest.mock('@/core/lib/receipts/upload-receipt', () => ({
  ...jest.requireActual('@/core/lib/receipts/upload-receipt'),
  uploadReceipt: (...args: unknown[]) => mockUpload(...args),
}));

interface Body {
  clientRequestId: string;
  receiptPath?: string;
  attachments?: string[];
}
const bodies = () => mockApi.writes().map((w) => w.body as Body);
const ids = () => bodies().map((b) => b.clientRequestId);
const slip: Receipt = {
  uri: 'file:///r.jpg',
  mime: 'image/jpeg',
  bytes: new ArrayBuffer(3),
  size: 3,
};
const input: PaymentInput = {
  subscriptionId: SUB_ID,
  student: STUDENT,
  amount: 145,
  currency: 'SAR',
  method: 'wallet',
  paidAt: '2026-10-01T10:00:00.000Z',
  receipt: null,
};
const SUB = subscription();
const lostAnswer = new TypeError('Network request failed');

async function open() {
  const { result, rerender } = await renderHook(
    ({ sub }: { sub: SubscriptionView }) => useRecordPayment({ studentId: 's1', sub, typed: null }),
    { initialProps: { sub: SUB }, wrapper: queryWrapper(createTestQueryClient()) },
  );
  return { form: result, pick: (sub: SubscriptionView) => rerender({ sub }) };
}
type Form = Awaited<ReturnType<typeof open>>['form'];
async function press(form: Form, over: Partial<PaymentInput> = {}) {
  const before = bodies().length;
  await act(async () => form.current.send({ ...input, ...over }));
  await waitFor(() => expect(bodies()).toHaveLength(before + 1));
  await act(async () => new Promise((drawn) => setTimeout(drawn, 0)));
  await waitFor(() => expect(form.current.saving).toBe(false));
}

beforeEach(() => {
  mockApi.reset();
  mockApi.onWrite(() => payment());
  mockUpload.mockReset();
});

test('two presses before the redraw are one upload and one request', async () => {
  let uploaded: (path: string) => void = () => undefined;
  mockUpload.mockImplementation(() => new Promise((resolve) => (uploaded = resolve)));
  const { form } = await open();
  await act(async () => {
    form.current.send({ ...input, receipt: slip });
    form.current.send({ ...input, receipt: slip });
  });
  await act(async () => uploaded('a.jpg'));
  await waitFor(() => expect(form.current.finished).toBe(true));
  expect(mockUpload).toHaveBeenCalledTimes(1);
  expect(bodies()).toEqual([expect.objectContaining({ receiptPath: 'a.jpg' })]);
});

test('each package has its own id: a lost answer keeps it while another package is paid', async () => {
  const { form, pick } = await open();
  mockApi.onWrite(() => Promise.reject(lostAnswer));
  await press(form);
  mockApi.onWrite(() => payment({ subscription_id: OLD_SUB_ID }));
  await pick(subscription({ id: OLD_SUB_ID }));
  await press(form, { subscriptionId: OLD_SUB_ID });
  await pick(SUB);
  await press(form, { amount: 60 });
  const [lost, other, again] = ids();
  expect(other).not.toBe(lost);
  expect(again).toBe(lost);
});

test('a second press beside the first leaves the next payment its own id, kept once lost', async () => {
  const wires: PromiseWithResolvers<PaymentView>[] = [];
  mockApi.onWrite(() => {
    const wire = Promise.withResolvers<PaymentView>();
    wires.push(wire);
    return wire.promise;
  });
  const { form } = await open();
  const send = () => form.current.send({ ...input, amount: 60 });
  await act(async () => {
    send();
    send();
  });
  await waitFor(() => expect(bodies()).toHaveLength(1));
  await act(async () => wires[0]?.resolve(payment({ amount: 40 })));
  await waitFor(() => expect(form.current.earlier?.amount).toBe(40));
  expect(form.current.finished).toBe(false);
  await act(async () => send());
  await waitFor(() => expect(bodies()).toHaveLength(2));
  await act(async () => wires[1]?.reject(lostAnswer));
  await waitFor(() => expect(form.current.error).toBe(lostAnswer));
  await waitFor(() => expect(form.current.saving).toBe(false));
  await act(async () => send());
  await waitFor(() => expect(bodies()).toHaveLength(3));
  const [first, next, again] = ids();
  expect(next).not.toBe(first);
  expect(again).toBe(next);
});

test('the payment after a booked one uploads its files anew: the first one holds the old paths', async () => {
  let n = 0;
  mockUpload.mockImplementation(async () => `up-${(n += 1)}.jpg`);
  // An earlier try booked 40 each time: the form stays, and its next press is a payment of its own.
  mockApi.onWrite(() => payment({ amount: 40 }));
  const { form } = await open();
  await press(form, { receipt: slip });
  await press(form, { receipt: slip });
  expect(bodies().map((b) => b.receiptPath)).toEqual(['up-1.jpg', 'up-2.jpg']);
  const bank = { method: 'bank', attachments: [{ kind: 'file', receipt: slip }] } as const;
  await press(form, { ...bank, attachments: [...bank.attachments] });
  await press(form, { ...bank, attachments: [...bank.attachments] });
  expect(
    bodies()
      .slice(2)
      .map((b) => b.attachments),
  ).toEqual([['up-3.jpg'], ['up-4.jpg']]);
});
