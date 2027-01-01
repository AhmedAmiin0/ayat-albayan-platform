import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '@/common/infra/http/db-fetch';
import { loadEnv } from '@/config/env/env';
import { compare, reasonOf, record } from '@/scripts/keep/index';
import { academy, serverOf, type Academy } from './keep.fakes';

const KEY = 'service-key';
const env = loadEnv({ SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: KEY });

const recordOf = (tables: Academy) => record(env, serverOf(tables));
const compareWith = (before: string, tables: Academy) => compare({ env, before }, serverOf(tables));
const failureOf = (run: Promise<unknown>): Promise<string> => run.then(() => 'passed', reasonOf);

const urlOf = (input: Parameters<FetchLike>[0]) => new Request(input).url;

/** One table answers with these rows, whatever was asked; the rest as always. */
const answering =
  (table: string, rows: unknown): FetchLike =>
  (input, init) =>
    urlOf(input).includes(`/rest/v1/${table}?`)
      ? Promise.resolve(Response.json(rows))
      : serverOf(academy())(input, init);

/** Never answers; ends only when the caller gives up. */
const stalled: FetchLike = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('gave up', 'TimeoutError'));
    });
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('what keep refuses', () => {
  it('a record that is empty, cut short or of nothing', async () => {
    const whole = await recordOf(academy());
    for (const before of ['', whole.slice(0, -20), '{}', '{"version":1,"sums":{}}'])
      expect(await failureOf(compareWith(before, academy()))).toMatch(/not a record/);
  });

  it('a read that fails: it names the table and the status, never the key', async () => {
    const down: FetchLike = () =>
      Promise.resolve(Response.json({ message: `bad ${KEY}`, code: 'x' }, { status: 401 }));
    const reason = await failureOf(record(env, down));
    expect(reason).toMatch(/^reading \w+ failed \(status 401\)$/);
  });

  it('settings that come back empty: the key is not the secret one', async () => {
    expect(await failureOf(recordOf({}))).toMatch(/no settings came back/);
  });

  it('a program that does not answer', async () => {
    const rows = serverOf(academy());
    const base = vi.fn<FetchLike>((input, init) =>
      new Request(input).url.includes('/rest/v1/')
        ? rows(input, init)
        : Promise.reject(new TypeError('connect 10.0.0.1')),
    );
    expect(await failureOf(record(env, base))).toBe('/settings/public did not answer');
  });

  it('a record that watched other columns than this version does', async () => {
    const before = (await recordOf(academy())).replace(/"watched":"\w/, (old) =>
      old.endsWith('0') ? `${old.slice(0, -1)}1` : `${old.slice(0, -1)}0`,
    );
    expect(await failureOf(compareWith(before, academy()))).toBe(
      'recorded by another version of keep: record again',
    );
  });

  it.each([
    ['without a column', [{ key: 'admin', base_role: 'admin', name_ar: 'a' }]],
    ['without its key', [{ key: null, base_role: 'admin', name_ar: 'a', name_en: 'b' }]],
    ['as something else than rows', { message: KEY }],
  ])('a table that comes back %s', async (_case, rows) => {
    const reason = await failureOf(record(env, answering('roles', rows)));
    expect(reason).toMatch(/^roles came back in an unexpected shape$/);
  });

  it('a call that stalls: each gets 10 seconds', async () => {
    const real = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => real(5));
    expect(await failureOf(record(env, stalled))).not.toBe('passed');
    expect(new Set(timeout.mock.calls.flat())).toEqual(new Set([10_000]));
  });
});
