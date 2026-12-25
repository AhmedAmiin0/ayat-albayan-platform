import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { staleAfterWrite } from '@/lib/query';
import { wire as onTheWay } from '@/test/wire';

const KEY = ['money', 'balance'];
const old = { paid: 0 };
const booked = { paid: 40 };

/** A read of the balance that answers when told to, with what was true when it began. */
function slowRead(client: QueryClient) {
  const wire = onTheWay<typeof old>();
  const read = client.fetchQuery({ queryKey: KEY, queryFn: () => wire.promise });
  read.catch(() => undefined);
  return async () => {
    wire.resolve(old);
    await vi.waitFor(() => expect(client.isFetching()).toBe(0));
  };
}

describe('staleAfterWrite', () => {
  it('a read begun before the write, with nobody looking: its answer is not taken any more', async () => {
    const client = new QueryClient();
    client.setQueryData(KEY, old);
    const answersLate = slowRead(client);
    await staleAfterWrite(client, ['money']);
    await answersLate();
    expect(client.getQueryState(KEY)?.isInvalidated).toBe(true);
    const next = client.fetchQuery({ queryKey: KEY, queryFn: () => booked, staleTime: 60_000 });
    expect(await next).toEqual(booked);
  });

  it('what is on the screen is read again at once', async () => {
    const client = new QueryClient();
    const queryFn = vi.fn(() => booked);
    client.setQueryData(KEY, old);
    const observer = new QueryObserver(client, { queryKey: KEY, queryFn, staleTime: 60_000 });
    const leave = observer.subscribe(() => undefined);
    await staleAfterWrite(client, ['money']);
    expect(observer.getCurrentResult().data).toEqual(booked);
    leave();
  });

  it('other keys stay as they are', async () => {
    const client = new QueryClient();
    client.setQueryData(['students'], old);
    await staleAfterWrite(client, ['money']);
    expect(client.getQueryState(['students'])?.isInvalidated).toBe(false);
  });
});
