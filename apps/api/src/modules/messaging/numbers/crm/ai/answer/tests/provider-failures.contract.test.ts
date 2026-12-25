import { describe, expect, it } from 'vitest';
import { adapterWith, ask, failure, hang } from './provider-fakes';

describe('the provider adapter: failures map to kinds by the SDK error classes', () => {
  it('no key saved: missing_key, and nothing is sent', async () => {
    const { adapter, fetch } = adapterWith(async () => failure(500, 'api_error'), { key: null });
    expect(await adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'missing_key' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('401: bad_key, not retried', async () => {
    const { adapter, fetch } = adapterWith(async () => failure(401, 'authentication_error'));
    expect(await adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'bad_key' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('429: busy, after the one retry of the client', async () => {
    const { adapter, fetch } = adapterWith(async () => failure(429, 'rate_limit_error'));
    expect(await adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'busy' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('500 and 529: busy', async () => {
    const down = adapterWith(async () => failure(500, 'api_error'));
    expect(await down.adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'busy' });
    const full = adapterWith(async () => failure(529, 'overloaded_error'));
    expect(await full.adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'busy' });
  });

  it('no answer in time: timeout; the caller giving up is a timeout too', async () => {
    const slow = adapterWith(hang);
    expect(await slow.adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'timeout' });
    const stop = new AbortController();
    stop.abort();
    const gone = adapterWith(hang);
    expect(await gone.adapter.ask(ask({ signal: stop.signal }))).toEqual({
      kind: 'failed',
      failure: 'timeout',
    });
  });

  it.each([
    [400, 'invalid_request_error'],
    [404, 'not_found_error'],
  ])('%i (a request or model the provider does not take): bad_answer', async (status, type) => {
    const { adapter } = adapterWith(async () => failure(status, type));
    expect(await adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'bad_answer' });
  });

  it('the model setting failing to load is a failure, not a throw', async () => {
    const { adapter } = adapterWith(async () => failure(500, 'api_error'), { model: 'boom' });
    expect(await adapter.ask(ask())).toMatchObject({ kind: 'failed' });
  });

  it('a network error: unreachable', async () => {
    const { adapter } = adapterWith(async () => {
      throw new TypeError('fetch failed');
    });
    expect(await adapter.ask(ask())).toEqual({ kind: 'failed', failure: 'unreachable' });
  });
});
