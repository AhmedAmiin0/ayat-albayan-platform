import { describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '@/common/infra/http/db-fetch';
import { loadEnv } from '@/config/env/env';
import { compare, reasonOf, record } from '@/scripts/keep/index';
import { academy, serverOf, type Academy } from './keep.fakes';

const KEY = 'service-key';
const env = loadEnv({ SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: KEY });

const recordOf = (tables: Academy, answer?: object) => record(env, serverOf(tables, answer));
const compareWith = (before: string, tables: Academy, answer?: object) =>
  compare({ env, before }, serverOf(tables, answer));
const failureOf = (run: Promise<unknown>): Promise<string> => run.then(() => 'passed', reasonOf);

describe('keep compare', () => {
  it('says same, twice, while nothing changed', async () => {
    const before = await recordOf(academy());
    const first = await compareWith(before, academy());
    expect(first).toEqual({ same: true, lines: [expect.stringMatching(/^same: \d+ checked$/)] });
    expect(await compareWith(before, academy())).toEqual(first);
  });

  it('names the one key that changed, without the old or the new value', async () => {
    const before = await recordOf(academy());
    const now = academy();
    now.settings = [
      { key: 'academy_timezone', value: 'Africa/Cairo', is_public: true },
      { key: 'makeup_window_days', value: 14, is_public: true },
    ];
    const answer = await compareWith(before, now);
    expect(answer).toEqual({
      same: false,
      lines: ['changed settings/academy_timezone/value'],
    });
    expect(before + JSON.stringify(answer)).not.toMatch(/Riyadh|Cairo/);
  });

  it('names a row that went and one that came', async () => {
    const before = await recordOf(academy());
    const now: Academy = { ...academy(), message_templates: [] };
    now.translation_overrides = [{ key: 'app.name', locale: 'ar', value: 'أكاديمية' }];
    const { same, lines } = await compareWith(before, now);
    expect(same).toBe(false);
    expect(lines).toContain('gone message_templates/welcome/ar/body_ar');
    expect(lines).toContain('new translation_overrides/app.name/ar/value');
    expect(lines.filter((line) => line.startsWith('changed'))).toEqual([]);
  });

  it('sees an answer to everyone change while its row stays', async () => {
    const before = await recordOf(academy());
    const answer = await compareWith(before, academy(), { academy_timezone: 'UTC', custom: {} });
    expect(answer.lines).toEqual(['changed /settings/public/academy_timezone']);
  });

  it('takes the same object with its keys in another order as the same', async () => {
    const before = await recordOf(academy(), { custom: { a: 1, b: { c: [1, 2], d: null } } });
    const turned = { custom: { b: { d: null, c: [1, 2] }, a: 1 } };
    expect((await compareWith(before, academy(), turned)).same).toBe(true);
    const list = { custom: { b: { d: null, c: [2, 1] }, a: 1 } };
    expect((await compareWith(before, academy(), list)).same).toBe(false);
  });

  it('reads past the thousand rows one answer holds', async () => {
    const many = (last: string) => ({
      ...academy(),
      translation_overrides: Array.from({ length: 1001 }, (_, i) => ({
        key: `k${String(i)}`,
        locale: 'ar',
        value: i === 1000 ? last : 'x',
      })),
    });
    const before = await recordOf(many('x'));
    const { lines } = await compareWith(before, many('y'));
    expect(lines).toEqual(['changed translation_overrides/k1000/ar/value']);
  });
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
});
