import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeRedis, settle } from '@/common/infra/cache/cache.fakes';
import { ar, BUNDLES } from '@/common/infra/i18n/server-text';
import type { OverrideRow, OverrideWrite, TranslationsRepo } from './translations.repo';
import { TranslationsService } from './translations.service';

const EDIT: OverrideWrite = { locale: 'ar', key: 'nav.leads', value: 'قائمة', actorId: 'u1' };

/** Two processes over one table, each with its own copy of the wording. */
function world() {
  const redis = fakeRedis();
  const rows: OverrideRow[] = [];
  const table = {
    all: vi.fn(() => Promise.resolve([...rows])),
    upsert: vi.fn((w: OverrideWrite) => Promise.resolve(void rows.push(w))),
    remove: vi.fn(() => Promise.resolve(void rows.splice(0))),
  };
  const process = () =>
    new TranslationsService(table as unknown as TranslationsRepo, redis.copy().cache);
  return { redis, table, saves: process(), prints: process() };
}

afterEach(() => {
  vi.restoreAllMocks();
  ar.nav.leads = BUNDLES.ar.nav.leads;
});

describe('TranslationsService with Redis (every process, the one that only prints too)', () => {
  it('a save and a restore reach every other process at once', async () => {
    const { saves, prints } = world();
    await saves.save(EDIT);
    await settle();
    expect(prints.overrides('ar').values).toEqual({ 'nav.leads': 'قائمة' });
    await saves.restore('ar', 'nav.leads');
    await settle();
    expect(prints.overrides('ar').values).toEqual({});
  });

  it('a refresh by the clock announces nothing', async () => {
    const { saves, table } = world();
    await saves.refresh();
    await settle();
    expect(table.all).toHaveBeenCalledTimes(1);
  });

  it('with Redis away the save is kept, and the others wait for their own refresh', async () => {
    const { redis, saves, prints, table } = world();
    redis.server.down = true;
    await expect(saves.save(EDIT)).resolves.toBeUndefined();
    await settle();
    expect(table.upsert).toHaveBeenCalledTimes(1);
    expect(prints.overrides('ar').values).toEqual({});
  });
});
