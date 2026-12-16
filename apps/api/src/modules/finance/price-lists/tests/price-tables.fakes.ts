import { PRICE_TABLE_V1, type PriceTable } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { vi } from 'vitest';
import type { PriceListRow } from '@/modules/finance/price-lists/price-tables.types';

export const V1_ID = '00000000-0000-4000-8000-0000000000a1';
export const V2_ID = '00000000-0000-4000-8000-0000000000a2';

const at = '2026-12-01T00:00:00.000Z';
const version = (id: string, n: number, data: PriceTable): PriceListRow => ({
  id,
  version: n,
  data,
  published_at: at,
  created_by: null,
  note: null,
});

export const V1: PriceListRow = version(V1_ID, 1, PRICE_TABLE_V1);
/** Every SAR base 10 above v1. */
export const V2: PriceListRow = version(V2_ID, 2, aPriceTable().raisedBy(10).build());

/** A PriceTables stand-in: v1 is current and nobody is pinned unless a test says so. */
export function fakePriceTables(current: PriceListRow = V1) {
  return {
    current: vi.fn(async () => current),
    byId: vi.fn(async (id: string) => [V1, V2].find((v) => v.id === id) ?? null),
    forStudent: vi.fn(async (_studentId: string) => current),
    pinFirst: vi.fn(async (_studentId: string, _row: PriceListRow) => undefined),
    pinIdIfUnset: vi.fn(async (_studentId: string, _id: string) => undefined),
    versions: vi.fn(async () => [current]),
    publish: vi.fn(),
    reset: vi.fn(),
  };
}
export type FakePriceTables = ReturnType<typeof fakePriceTables>;
