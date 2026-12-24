import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '@/common/infra/http/db-fetch';
import { loadEnv } from '@/config/env/env';
import { reasonOf, rowCheck } from './row-check';

const KEY = 'service-key';
const URL_ = 'https://db.test';
const envOf = (more: Record<string, string> = {}) =>
  loadEnv({ SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE_KEY: KEY, ...more });

const answers = (status: number, body: unknown) =>
  vi.fn<FetchLike>(() => Promise.resolve(Response.json(body, { status })));

/** Never answers; ends only when the caller gives up. */
const stalled: FetchLike = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () =>
      reject(new DOMException('aborted', 'AbortError')),
    );
  });

const failureOf = (check: Promise<void>): Promise<string> => check.then(() => 'passed', reasonOf);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('rowCheck', () => {
  it('passes on one row', async () => {
    await expect(rowCheck(envOf(), answers(200, [{ id: 'r1' }]))).resolves.toBeUndefined();
  });

  it('fails on a refused key and says the status, never the key or the address', async () => {
    const refused = answers(401, { message: `Invalid API key ${KEY} at ${URL_}`, code: 'x' });
    const reason = await failureOf(rowCheck(envOf(), refused));
    expect(reason).toContain('401');
    expect(reason).not.toMatch(/service-key|db\.test/);
  });

  it('fails on an empty list: a publishable key gives no error, only no row', async () => {
    await expect(failureOf(rowCheck(envOf(), answers(200, [])))).resolves.toMatch(/no row/);
  });

  it('fails when the address does not answer, without naming it', async () => {
    const down: FetchLike = () => Promise.reject(new TypeError(`connect ${URL_}`));
    vi.useFakeTimers();
    const reason = failureOf(rowCheck(envOf(), down));
    await vi.runAllTimersAsync();
    await expect(reason).resolves.toBe('the read failed (status 0)');
  });

  it('gives a stalled call 10 seconds, then fails', async () => {
    const real = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => real(5));
    await expect(rowCheck(envOf(), stalled)).rejects.toThrow();
    expect(new Set(timeout.mock.calls.flat())).toEqual(new Set([10_000]));
  });

  it('limits the whole read, not only each call: a retry that stalls does not start anew', async () => {
    const real = AbortSignal.timeout.bind(AbortSignal);
    const never = new AbortController().signal;
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(never).mockReturnValueOnce(real(5));
    await expect(rowCheck(envOf(), stalled)).rejects.toThrow('the read failed');
  });

  it('asks the address for rows with the new key when both are set', async () => {
    const base = answers(200, [{ id: 'r1' }]);
    const joined = { SUPABASE_ROWS_URL: 'http://db:8000', SUPABASE_SECRET_KEY: 'sb_secret_test' };
    await rowCheck(envOf(joined), base);
    const [[input, init] = ['http://none']] = base.mock.calls;
    const sent = new Request(input, init);
    expect(sent.url).toBe('http://db:8000/rest/v1/roles?select=id&limit=1');
    expect(sent.headers.get('apikey')).toBe('sb_secret_test');
  });
});

describe('reasonOf', () => {
  it('names a wrong setting in one line, never its value', async () => {
    const wrong = { WORKER_KICK_SECRET: 'short-text', SUPABASE_ROWS_URL: 'http://u:p@x' };
    const start = Promise.resolve(wrong)
      .then(envOf)
      .then((env) => rowCheck(env));
    const reason = await failureOf(start);
    expect(reason).toBe('wrong settings: SUPABASE_ROWS_URL, WORKER_KICK_SECRET');
  });

  it('says nothing of an error it does not know', () => {
    expect(reasonOf('service-key')).toBe('unknown error');
  });
});
