import type { PriceListVersion, PriceListVersions } from '@ab/shared';
import { aPriceTable } from '@ab/money/testing';

// Invented versions for the price list tests: v2 raised every v1 price by 10 SAR.

export const V1_ID = '7a000000-0000-4000-8000-000000000001';
export const V2_ID = '7a000000-0000-4000-8000-000000000002';
export const STUDENT = '44444444-4444-4444-8444-444444444444';

export const v1: PriceListVersion = {
  id: V1_ID,
  version: 1,
  data: aPriceTable().build(),
  published_at: '2026-01-01T09:00:00Z',
  created_by: null,
  note: null,
};

export const v2: PriceListVersion = {
  id: V2_ID,
  version: 2,
  data: aPriceTable().raisedBy(10).build(),
  published_at: '2026-12-16T22:30:00Z',
  created_by: STUDENT,
  note: 'أسعار العام الجديد',
};

export const versions: PriceListVersions = { versions: [v2, v1] };
