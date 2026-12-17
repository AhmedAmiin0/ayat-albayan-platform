import { PRICE_TABLE_V1 } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PriceTables, PRICE_CACHE_TTL_MS } from '@/modules/finance/price-lists/price-tables';
import type { StudentPin } from '@/modules/finance/price-lists/price-tables.types';
import { V1, V1_ID, V2, V2_ID } from './price-tables.fakes';

const stored = (row: typeof V1) => ({ ...row, data: JSON.parse(JSON.stringify(row.data)) });

function repo() {
  return {
    current: vi.fn(async () => stored(V2)),
    byId: vi.fn(async (id: string) => [V1, V2].map(stored).find((r) => r.id === id) ?? null),
    versions: vi.fn(async () => [stored(V2), stored(V1)]),
    publish: vi.fn(async () => stored(V2)),
    studentPin: vi.fn(async (): Promise<StudentPin | null> => null),
    pinIfUnset: vi.fn(async () => undefined),
    setStudentPlan: vi.fn(),
  };
}

let r: ReturnType<typeof repo>;
let tables: PriceTables;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-17T08:00:00Z'));
  r = repo();
  tables = new PriceTables(r as never);
});
afterEach(() => vi.useRealTimers());

describe('PriceTables.current: the newest version, cached a short while', () => {
  it('reads and parses the newest row', async () => {
    expect(await tables.current()).toEqual(V2);
  });

  it('a second read within the TTL does not hit the database; after it, it does', async () => {
    await tables.current();
    vi.setSystemTime(Date.now() + PRICE_CACHE_TTL_MS - 1);
    await tables.current();
    expect(r.current).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 1);
    await tables.current();
    expect(r.current).toHaveBeenCalledTimes(2);
  });

  it('reset() drops the cached row at once (the published event)', async () => {
    await tables.current();
    tables.reset();
    await tables.current();
    expect(r.current).toHaveBeenCalledTimes(2);
  });

  it('no version at all is an error, not a price', async () => {
    r.current.mockResolvedValueOnce(null as never);
    await expect(tables.current()).rejects.toThrow('price_list_missing');
  });

  it('a stored table that breaks the schema is refused', async () => {
    r.current.mockResolvedValueOnce({ ...stored(V2), data: { tiers: [] } });
    await expect(tables.current()).rejects.toThrow();
  });
});

describe('PriceTables.byId / forStudent', () => {
  it('byId: the parsed version, or null', async () => {
    expect(await tables.byId(V1_ID)).toEqual(V1);
    expect(await tables.byId('00000000-0000-4000-8000-000000000999')).toBeNull();
  });

  it('a pinned student is priced from its own version', async () => {
    r.studentPin.mockResolvedValueOnce({ id: 's1', price_list_id: V1_ID });
    expect(await tables.forStudent('s1')).toEqual(V1);
  });

  it('a student with no pin (or no row) gets the current version', async () => {
    r.studentPin.mockResolvedValueOnce({ id: 's1', price_list_id: null });
    expect(await tables.forStudent('s1')).toEqual(V2);
    expect(await tables.forStudent('s2')).toEqual(V2);
  });

  it('an unpinned student reads the newest version past the cache: a money write never lags', async () => {
    await tables.current();
    r.current.mockResolvedValue(stored(V1));
    expect(await tables.forStudent('s1')).toEqual(V1);
  });

  it('pinFirst pins only an unpinned student, to the version it was priced from', async () => {
    await tables.pinFirst('s1', V2);
    expect(r.pinIfUnset).toHaveBeenCalledWith('s1', V2_ID);
  });
});

describe('PriceTables.versions / publish', () => {
  it('versions: newest first, parsed', async () => {
    expect(await tables.versions()).toEqual([V2, V1]);
  });

  it('publish answers the new version and forgets the cached current one', async () => {
    await tables.current();
    const data = aPriceTable().raisedBy(10).build();
    const input = { data, note: 'x', actorId: 'a1', requestId: 'q1', basedOn: 'v1' };
    expect(await tables.publish(input)).toEqual(V2);
    expect(r.publish).toHaveBeenCalledWith(input);
    await tables.current();
    expect(r.current).toHaveBeenCalledTimes(2);
    expect(PRICE_TABLE_V1).not.toEqual(data);
  });
});
