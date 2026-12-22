import { pickRead } from '@/inbox/leads/crm/contacts/parts/PickSheet';

const refetch = jest.fn(async () => undefined);

test('no answer yet is loading; a failure with nothing read is failed', () => {
  expect(pickRead({ data: undefined, isError: false, refetch }).state).toBe('loading');
  expect(pickRead({ data: undefined, isError: true, refetch }).state).toBe('failed');
});

test('an answer is done, even when a later refresh failed', () => {
  expect(pickRead({ data: { items: [] }, isError: false, refetch }).state).toBe('done');
  expect(pickRead({ data: { items: [] }, isError: true, refetch }).state).toBe('done');
});

test('retry reads again', () => {
  pickRead({ data: undefined, isError: true, refetch }).onRetry();
  expect(refetch).toHaveBeenCalledTimes(1);
});
