import { describe, expect, it } from 'vitest';
import { duplicateOpenPackageSchema } from '../subscriptions.schemas';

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
