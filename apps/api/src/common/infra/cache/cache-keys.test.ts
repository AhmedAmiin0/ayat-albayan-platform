import { expect, it } from 'vitest';
import { financeCardKey, permissionKey } from './cache-keys';

it('a key names exactly whose or which window its value is', () => {
  expect(permissionKey('u1')).toBe('perm:u1');
  const window = { from: new Date('2026-12-01T00:00:00Z'), to: new Date('2027-01-01T00:00:00Z') };
  expect(financeCardKey(window)).toBe(
    'finance-card:2026-12-01T00:00:00.000Z:2027-01-01T00:00:00.000Z',
  );
});
