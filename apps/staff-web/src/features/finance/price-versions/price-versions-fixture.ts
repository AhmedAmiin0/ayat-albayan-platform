import { PRICE_TABLE_V1 } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import type { PriceListVersion } from '@ab/shared';

// Test rows shaped like GET /price-lists (docs/71 Part 4). Not imported by app code.

export const V1: PriceListVersion = {
  id: '5d0c6f1e-1111-4a8e-9b00-000000000001',
  version: 1,
  data: PRICE_TABLE_V1,
  published_at: '2026-11-01T09:00:00Z',
  created_by: null,
  note: null,
};

export const V2: PriceListVersion = {
  id: '5d0c6f1e-2222-4a8e-9b00-000000000002',
  version: 2,
  data: aPriceTable().raisedBy(10).build(),
  published_at: '2026-12-10T09:00:00Z',
  created_by: '5d0c6f1e-3333-4a8e-9b00-000000000003',
  note: 'زيادة بداية العام',
};

export const STUDENT_ID = '5d0c6f1e-4444-4a8e-9b00-000000000004';
