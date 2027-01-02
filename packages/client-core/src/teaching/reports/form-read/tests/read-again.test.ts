import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { readAgainIfReading } from '../read-again';

const KEY = ['form', 'l-1'];
const tick = () => new Promise((done) => setTimeout(done, 0));

function reading() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const answers: ((text: string) => void)[] = [];
  const queryFn = vi.fn(() => new Promise<string>((done) => answers.push(done)));
  client.setQueryData(KEY, 'before', { updatedAt: 0 });
  const stop = new QueryObserver(client, { queryKey: KEY, queryFn }).subscribe(() => undefined);
  return { client, answers, queryFn, stop };
}

describe('readAgainIfReading', () => {
  it('a read under way is asked again, so its older answer never lands on the saved copy', async () => {
    const { client, answers, queryFn, stop } = reading();
    client.setQueryData(KEY, 'saved');
    readAgainIfReading(client, ['form']);
    await tick();
    expect(queryFn).toHaveBeenCalledTimes(2);
    answers[0]?.('older');
    await tick();
    expect(client.getQueryData(KEY)).toBe('saved');
    answers[1]?.('saved and newer');
    await tick();
    expect(client.getQueryData(KEY)).toBe('saved and newer');
    stop();
  });

  it('a page that was left while it was read is asked again too', async () => {
    const { client, queryFn, stop } = reading();
    stop();
    readAgainIfReading(client, KEY);
    await tick();
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it('with no read under way nothing is read', async () => {
    const { client, answers, queryFn, stop } = reading();
    answers[0]?.('done');
    await tick();
    readAgainIfReading(client, KEY);
    await tick();
    expect(queryFn).toHaveBeenCalledTimes(1);
    stop();
  });
});
