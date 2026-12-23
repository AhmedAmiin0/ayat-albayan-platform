import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  numbersOverlay,
  setNumbersOverlay,
} from '@/common/configuration/integrations/numbers-overlay';
import { config, configWith } from './numbers.config.fakes';
import { numberRow } from '@/modules/messaging/numbers/numbers.fakes';

afterEach(() => setNumbersOverlay(null));

describe('NumbersConfig', () => {
  it("legacy clears the overlay and never reads the messaging numbers (today's config untouched)", async () => {
    setNumbersOverlay({ values: { WA_PHONE_NUMBER_ID: 'x' }, numberIds: {} });
    const defaults = vi.fn(async () => [numberRow()]);
    const all = vi.fn(async () => [numberRow()]);
    expect(await config('legacy', defaults, all).refresh()).toBe(true);
    expect(numbersOverlay()).toBeNull();
    expect(defaults).not.toHaveBeenCalled();
    expect(all).not.toHaveBeenCalled();
  });

  it("module sets each role's default number as the line keys", async () => {
    await config('module').refresh();
    expect(numbersOverlay()?.values).toMatchObject({
      WA_PHONE_NUMBER_ID: '1000000001',
      WA_ACCESS_TOKEN: 'token-fake',
      WA_CHAT_PHONE_NUMBER_ID: '',
    });
    expect(numbersOverlay()?.numberIds).toEqual({ notifications: numberRow().id });
  });

  it('module carries every number (enabled or not) with its own credentials (docs/23c)', async () => {
    const spare = numberRow({
      id: '00000000-0000-4000-8000-0000000000a2',
      phone_number_id: '1000000002',
      is_default: false,
      enabled: false,
    });
    await config(
      'module',
      undefined,
      vi.fn(async () => [numberRow(), spare]),
    ).refresh();
    const numbers = numbersOverlay()?.numbers ?? [];
    expect(numbers.map((n) => [n.id, n.enabled, n.fallback_rank])).toEqual([
      [numberRow().id, true, 100],
      [spare.id, false, 100],
    ]);
    expect(numbers[1]?.env).toBeNull();
  });

  it("reads every number's secrets in one call, the defaults' among them", async () => {
    const spare = numberRow({ id: '00000000-0000-4000-8000-0000000000a2', is_default: false });
    const read = vi.fn(async () => ({ access_token: 'token-fake' }));
    const token = (id: string) => [id, { access_token: `token-${id.slice(-2)}` }] as const;
    const readMany = vi.fn(async (ids: readonly string[]) => new Map(ids.map(token)));
    const all = vi.fn(async () => [numberRow(), spare]);
    const c = configWith('module', { all, read, readMany });
    await c.refresh();
    // An empty list asks nothing (NumbersSecrets.readMany).
    const asked = readMany.mock.calls.filter(([ids]) => ids.length > 0);
    expect(asked).toEqual([[[numberRow().id, spare.id]]]);
    expect(read).not.toHaveBeenCalled();
    expect(numbersOverlay()?.values.WA_ACCESS_TOKEN).toBe('token-a1');
  });

  it('a failed boot load in module mode fails closed: no line, no number', async () => {
    const failing = vi.fn(async () => Promise.reject(new Error('db down')));
    expect(await config('module', failing).refresh()).toBe(false);
    expect(numbersOverlay()?.numbers).toEqual([]);
    expect(numbersOverlay()?.values.WA_PHONE_NUMBER_ID).toBe('');
  });

  it('a failed load after a good one keeps the current state and never throws', async () => {
    const defaults = vi.fn(async () => [numberRow()]);
    const c = config('module', defaults);
    await c.refresh();
    const prev = numbersOverlay()?.values;
    defaults.mockRejectedValueOnce(new Error('db down'));
    expect(await c.refresh()).toBe(false);
    expect(numbersOverlay()?.values).toEqual(prev);
  });

  it('onModuleInit reads nothing when the database config is off (vitest: INTEGRATION_CONFIG_FROM_DB=false)', async () => {
    const defaults = vi.fn(async () => [numberRow()]);
    const c = config('module', defaults);
    vi.stubEnv('INTEGRATION_CONFIG_FROM_DB', 'false');
    await c.onModuleInit();
    c.onModuleDestroy();
    vi.unstubAllEnvs();
    expect(defaults).not.toHaveBeenCalled();
    expect(numbersOverlay()).toBeNull();
  });
});
