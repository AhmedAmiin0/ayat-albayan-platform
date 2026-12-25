import { describe, expect, it } from 'vitest';
import { loadEnv } from '@/config/env/env';
import { compare, record } from '@/scripts/keep/index';
import { academy, serverOf, type Academy } from './keep.fakes';

const env = loadEnv({ SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k' });

const recordOf = (tables: Academy, answer?: object) => record(env, serverOf(tables, answer));
const compareWith = (before: string, tables: Academy, answer?: object) =>
  compare({ env, before }, serverOf(tables, answer));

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
        key: `k${String(9999 - i)}`,
        locale: 'ar',
        value: i === 0 || i === 1000 ? last : 'x',
      })),
    });
    const before = await recordOf(many('x'));
    const { lines } = await compareWith(before, many('y'));
    expect(lines).toEqual([
      'changed translation_overrides/k8999/ar/value',
      'changed translation_overrides/k9999/ar/value',
    ]);
  });
});
