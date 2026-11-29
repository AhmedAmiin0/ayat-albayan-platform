import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { openPackageOverlap } from '../open-package-overlap';

const ID = '5b000000-0000-4000-8000-000000000001';

describe('openPackageOverlap', () => {
  it('the 400 gives the first day and the unpaid package in the way', () => {
    const body = {
      code: 'renewal_overlaps_current',
      from: '2026-12-27',
      id: ID,
      status: 'unpaid',
      until: '2026-12-26',
    };
    expect(openPackageOverlap(new ApiError(400, body))).toEqual(body);
  });

  it('anything else is not an overlap', () => {
    expect(
      openPackageOverlap(new ApiError(409, { code: 'duplicate_open_package', id: ID })),
    ).toBeNull();
    expect(openPackageOverlap(new ApiError(400, { code: 'renewal_overlaps_current' }))).toBeNull();
    expect(openPackageOverlap(new Error('offline'))).toBeNull();
  });
});
