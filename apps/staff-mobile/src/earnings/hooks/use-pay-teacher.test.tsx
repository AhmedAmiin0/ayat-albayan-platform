import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import { PAYMENT } from '@/earnings/testing/fixtures';
import type { PayInput } from '@/earnings/lib/pay-draft';
import { usePayTeacher } from './use-pay-teacher';
import { bySend, mockCall } from '@ab/testing/mock-call';

const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockUpload = jest.fn();
jest.mock('./upload-receipt', () => ({
  uploadTeacherReceipt: (...a: unknown[]) => mockUpload(...a),
}));

const receipt = {
  uri: 'file:///r.jpg',
  mime: 'image/jpeg' as const,
  bytes: new ArrayBuffer(3),
  size: 3,
};
const input: PayInput = {
  amount: 60,
  method: 'cash',
  daysAgo: 0,
  paidAt: '2026-10-01T10:00:00.000Z',
  receipt: null,
  earningIds: ['e2'],
};

const onPaid = jest.fn();
const open = (client = createTestQueryClient()) =>
  renderHook(
    () =>
      usePayTeacher({
        teacherId: 't1',
        paid: 100,
        fits: () => true,
        onPaid,
        onEarlier: jest.fn(),
      }),
    {
      wrapper: queryWrapper(client),
    },
  );

beforeEach(() => {
  mockApiSend.mockReset();
  mockUpload.mockReset();
  onPaid.mockReset();
});

test('POST without a receipt: the ticked ids, the amount and a clientRequestId', async () => {
  mockApiSend.mockResolvedValue({ payment: PAYMENT, replayed: false });
  const { result } = await open();
  await act(async () => result.current.send(input));
  await waitFor(() => expect(onPaid).toHaveBeenCalledWith(false));
  expect(mockUpload).not.toHaveBeenCalled();
  expect(mockApiSend).toHaveBeenCalledWith('POST', '/teacher-earnings/t1/payments', {
    clientRequestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    amount: 60,
    method: 'cash',
    paidAt: input.paidAt,
    earningIds: ['e2'],
  });
});

test('a failed POST then a retry: same clientRequestId, the receipt is not uploaded twice', async () => {
  mockUpload.mockResolvedValue('t1/a.jpg');
  mockApiSend
    .mockRejectedValueOnce(new TypeError('Network request failed'))
    .mockResolvedValue({ payment: { ...PAYMENT, amount: 60 }, replayed: true });
  const { result } = await open();
  const withReceipt = { ...input, receipt, earningIds: undefined };
  await act(async () => result.current.send(withReceipt));
  await waitFor(() => expect(result.current.error).not.toBeNull());
  await act(async () => result.current.send(withReceipt));
  await waitFor(() => expect(onPaid).toHaveBeenCalledWith(true));
  expect(mockUpload).toHaveBeenCalledTimes(1);
  const [first, second] = mockApiSend.mock.calls.map(
    (c) => c[2] as { clientRequestId: string; receiptPath: string; earningIds?: string[] },
  );
  expect(second?.clientRequestId).toBe(first?.clientRequestId);
  expect(first?.receiptPath).toBe('t1/a.jpg');
  expect(first?.earningIds).toBeUndefined();
});

test('after success a form opened anew gets a new clientRequestId; the teacher’s earnings refetch', async () => {
  mockApiSend.mockResolvedValue({ payment: PAYMENT, replayed: false });
  const client = createTestQueryClient();
  const spy = jest.spyOn(client, 'invalidateQueries');
  const { result } = await open(client);
  await act(async () => result.current.send(input));
  await waitFor(() => expect(onPaid).toHaveBeenCalledTimes(1));
  await act(async () => result.current.send(input));
  expect(mockApiSend).toHaveBeenCalledTimes(1);
  const opened = await open(client);
  await act(async () => opened.result.current.send(input));
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledTimes(2));
  const [a, b] = mockApiSend.mock.calls.map(
    (c) => (c[2] as { clientRequestId: string }).clientRequestId,
  );
  expect(a).not.toBe(b);
  expect(spy).toHaveBeenCalledWith({ queryKey: ['teacher-earnings', 't1'], refetchType: 'all' });
});

test('an earlier try booked another amount: not paid, and the next payment uploads its slip anew', async () => {
  mockUpload.mockResolvedValueOnce('t1/a.jpg').mockResolvedValueOnce('t1/b.jpg');
  mockApiSend
    .mockResolvedValueOnce({ payment: { ...PAYMENT, amount: 40 }, replayed: true })
    .mockResolvedValue({ payment: { ...PAYMENT, amount: 60 }, replayed: false });
  const { result } = await open();
  await act(async () => result.current.send({ ...input, receipt }));
  await waitFor(() => expect(result.current.earlier?.amount).toBe(40));
  expect(onPaid).not.toHaveBeenCalled();
  await act(async () => result.current.send({ ...input, receipt }));
  await waitFor(() => expect(onPaid).toHaveBeenCalledWith(false));
  const paths = mockApiSend.mock.calls.map((c) => (c[2] as { receiptPath: string }).receiptPath);
  expect(paths).toEqual(['t1/a.jpg', 't1/b.jpg']);
});
