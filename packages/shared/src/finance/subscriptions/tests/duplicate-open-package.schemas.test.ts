import { describe, expect, it } from 'vitest';
import { duplicateOpenPackageSchema, renewalOverlapSchema } from '../subscriptions.schemas';

const ID = '5b000000-0000-4000-8000-000000000001';

describe('duplicateOpenPackageSchema: the 409 body clients read', () => {
  it('keeps the open package’s id', () => {
    const body = { code: 'duplicate_open_package', message: 'duplicate_open_package', id: ID };
    expect(duplicateOpenPackageSchema.parse(body)).toEqual({
      code: 'duplicate_open_package',
      id: ID,
    });
  });

  it('refuses another code or a missing id', () => {
    expect(duplicateOpenPackageSchema.safeParse({ code: 'has_payments', id: ID }).success).toBe(
      false,
    );
    expect(duplicateOpenPackageSchema.safeParse({ code: 'duplicate_open_package' }).success).toBe(
      false,
    );
  });
});

describe('renewalOverlapSchema: the 400 body clients read', () => {
  it('keeps the first day and the package in the way', () => {
    const body = { code: 'renewal_overlaps_current', from: '2026-12-27', id: ID, status: 'unpaid', until: '2026-12-26' };
    expect(renewalOverlapSchema.parse(body)).toEqual(body);
  });

  it('an older API answers only the day; another code is refused', () => {
    expect(renewalOverlapSchema.parse({ code: 'renewal_overlaps_current', from: '2026-12-27' })).toEqual({
      code: 'renewal_overlaps_current',
      from: '2026-12-27',
    });
    expect(renewalOverlapSchema.safeParse({ code: 'has_payments', from: '2026-12-27' }).success).toBe(false);
  });
});
