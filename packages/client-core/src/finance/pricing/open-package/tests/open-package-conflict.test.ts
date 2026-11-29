import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { openPackageConflict } from '../open-package-conflict';

const ID = '5b000000-0000-4000-8000-000000000001';

describe('openPackageConflict', () => {
  it('the 409 duplicate_open_package gives the open package’s id', () => {
    const e = new ApiError(409, {
      code: 'duplicate_open_package',
      message: 'duplicate_open_package',
      id: ID,
    });
    expect(openPackageConflict(e)).toBe(ID);
  });

  it('any other failure is not a duplicate', () => {
    expect(
      openPackageConflict(
        new ApiError(400, { code: 'renewal_overlaps_current', from: '2026-12-21' }),
      ),
    ).toBeNull();
    expect(openPackageConflict(new ApiError(409, { code: 'duplicate_open_package' }))).toBeNull();
    expect(openPackageConflict(new Error('offline'))).toBeNull();
  });
});
