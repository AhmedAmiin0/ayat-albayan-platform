import { act, renderHook, waitFor } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import type { PaymentView } from '@ab/money';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { OLD_SUB_ID, payment, STUDENT, SUB_ID } from '@/payments/fixtures';
import type { PaymentInput } from '@/payments/lib/optimistic';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useRecordPayment } from './use-record-payment';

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
const open = async () => {
  const wrapper = queryWrapper(createTestQueryClient());
  return (await renderHook(() => useRecordPayment('s1'), { wrapper })).result;
};
type Form = Awaited<ReturnType<typeof open>>;
async function press(form: Form, over: Partial<PaymentInput> = {}) {
  const before = bodies().length;
  await act(async () => form.current.mutate({ ...input, ...over }));
  await waitFor(() => expect(bodies()).toHaveLength(before + 1));
  await waitFor(() => expect(form.current.isPending).toBe(false));
}

beforeEach(() => {
  mockApi.reset();
  mockApi.onWrite(() => payment());
  mockUpload.mockReset();
});

test('two presses before the redraw share one id, however late the second upload ends', async () => {
  let uploaded: (path: string) => void = () => undefined;
  mockUpload
    .mockResolvedValueOnce('a.jpg')
    .mockImplementationOnce(() => new Promise((resolve) => (uploaded = resolve)));
  const form = await open();
  await act(async () => {
    form.current.mutate({ ...input, receipt: slip });
    form.current.mutate({ ...input, receipt: slip });
  });
  await waitFor(() => expect(bodies()).toHaveLength(1));
  await act(async () => uploaded('b.jpg'));
  await waitFor(() => expect(bodies()).toHaveLength(2));
  expect(bodies()[1]?.clientRequestId).toBe(bodies()[0]?.clientRequestId);
});

test('each package has its own id: a lost answer keeps it while another package is paid', async () => {
  const form = await open();
  mockApi.onWrite(() => Promise.reject(new TypeError('Network request failed')));
  await press(form);
  mockApi.onWrite(() => payment({ subscription_id: OLD_SUB_ID }));
  await press(form, { subscriptionId: OLD_SUB_ID });
  await press(form, { amount: 60 });
  const [lost, other, again] = bodies().map((b) => b.clientRequestId);
  expect(other).not.toBe(lost);
  expect(again).toBe(lost);
});

test('a late second answer for a booked id leaves the next payment its own id', async () => {
  const wires: PromiseWithResolvers<PaymentView>[] = [];
  mockApi.onWrite(() => {
    const wire = Promise.withResolvers<PaymentView>();
    wires.push(wire);
    return wire.promise;
  });
  const form = await open();
  const send = () => form.current.mutate({ ...input, amount: 60 });
  const settle = async (n: number, how: 'reject' | 'resolve', value: unknown) =>
    act(async () => wires[n]?.[how](value as PaymentView));
  const earlier = payment({ amount: 40 });
  await act(async () => {
    send();
    send();
  });
  await waitFor(() => expect(bodies()).toHaveLength(2));
  await settle(1, 'resolve', earlier);
  await act(async () => send());
  await waitFor(() => expect(bodies()).toHaveLength(3));
  await settle(2, 'reject', new TypeError('Network request failed'));
  await settle(0, 'resolve', earlier);
  await act(async () => send());
  await waitFor(() => expect(bodies()).toHaveLength(4));
  const [first, second, next, again] = bodies().map((b) => b.clientRequestId);
  expect(second).toBe(first);
  expect(next).not.toBe(first);
  expect(again).toBe(next);
});

test('the payment after a booked one uploads its files anew: the first one holds the old paths', async () => {
  let n = 0;
  mockUpload.mockImplementation(async () => `up-${(n += 1)}.jpg`);
  const form = await open();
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
