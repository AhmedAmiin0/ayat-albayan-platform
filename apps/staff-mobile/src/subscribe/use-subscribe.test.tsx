import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import { CHILD, savedFor } from './fixtures';
import { useCreateSubscription, type SubscribeInput } from './use-subscribe';
import { bySend, mockCall } from '@ab/testing/mock-call';

const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const input: SubscribeInput = {
  studentId: CHILD,
  pricing: { duration: 45, discount: 0, tier: 'standard' },
  startsOn: '2026-10-03',
};
/** The API's answer to `input`. */
const made = savedFor(input);
const keyOf = (call: number) =>
  (mockApiSend.mock.calls[call]?.[2] as { clientRequestId: string }).clientRequestId;

/** The form filled in with `input`; `save` presses its button and waits for the answer. */
async function setup(client = createTestQueryClient()) {
  const { result, rerender } = await renderHook(
    (form: SubscribeInput) => useCreateSubscription(form.studentId, form),
    { initialProps: input, wrapper: queryWrapper(client) },
  );
  const save = async (sent: SubscribeInput = input) => {
    await rerender(sent);
    await act(async () => result.current.send(sent));
    await waitFor(() => expect(client.isMutating()).toBe(0));
  };
  return { result, save };
}

beforeEach(() => jest.clearAllMocks());

test('a double tap joins the save in flight: one POST /subscriptions with a key', async () => {
  mockApiSend.mockResolvedValue(made);
  const { result } = await setup();
  await act(async () => {
    result.current.send(input);
    result.current.send(input);
  });
  await waitFor(() => expect(result.current.saved?.id).toBe('new-sub'));
  expect(mockApiSend).toHaveBeenCalledTimes(1);
  expect(mockApiSend).toHaveBeenCalledWith('POST', '/subscriptions', {
    ...input,
    notes: null,
    clientRequestId: keyOf(0),
  });
  expect(keyOf(0)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4/);
});

test('a retry after a 502 (the row may exist) re-sends the same key, so the API replays the first package', async () => {
  mockApiSend.mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce(made);
  const { result, save } = await setup();
  await save();
  await save();
  await waitFor(() => expect(result.current.saved?.id).toBe('new-sub'));
  expect(keyOf(1)).toBe(keyOf(0));
});

test('a changed day on the same screen keeps the key: one package per open screen', async () => {
  mockApiSend.mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce(made);
  const { save } = await setup();
  await save();
  await save({ ...input, startsOn: '2026-10-04' });
  expect(keyOf(1)).toBe(keyOf(0));
});

test('a saved package makes the packages and receivables lists stale', async () => {
  mockApiSend.mockResolvedValue(made);
  const client = createTestQueryClient();
  const lists = [['subscriptions', 'list', { page: 1 }], ['receivables']];
  lists.forEach((key) => client.setQueryData(key, { items: [] }));
  const { save } = await setup(client);
  await save();
  lists.forEach((key) => expect(client.getQueryState(key)?.isInvalidated).toBe(true));
});

test('a lost answer, then a sibling: a new key, never the first package', async () => {
  mockApiSend.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(made);
  const { save } = await setup();
  await save();
  await save({ ...input, studentId: 'sibling' });
  expect(keyOf(1)).not.toBe(keyOf(0));
});

test('a lost answer, then another price: the same key, and the first package is no save', async () => {
  mockApiSend.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(made);
  const { result, save } = await setup();
  await save();
  await save({ ...input, pricing: { ...input.pricing, duration: 60 } });
  expect(keyOf(1)).toBe(keyOf(0));
  await waitFor(() => expect(result.current.earlier).toEqual(made));
  expect(result.current.saved).toBeUndefined();
});
