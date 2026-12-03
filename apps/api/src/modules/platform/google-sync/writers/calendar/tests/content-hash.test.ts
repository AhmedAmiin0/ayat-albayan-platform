import { describe, expect, it } from 'vitest';
import { contentHash } from '@/modules/platform/google-sync/writers/calendar/content-hash';

describe('contentHash', () => {
  it('hashes the same content the same whatever the key order, at every level', () => {
    const a = { b: 1, a: { d: [{ y: 2, x: 1 }], c: 'x' } };
    const b = { a: { c: 'x', d: [{ x: 1, y: 2 }] }, b: 1 };
    expect(contentHash(a)).toBe(contentHash(b));
  });

  it('keeps array order: a reordered list is a change', () => {
    expect(contentHash([1, 2])).not.toBe(contentHash([2, 1]));
  });

  it('hashes a changed value differently', () => {
    expect(contentHash({ a: 'x' })).not.toBe(contentHash({ a: 'y' }));
  });

  it('hashes scalars and null as their JSON', () => {
    expect(contentHash(null)).toMatch(/^[0-9a-f]{64}$/);
    expect(contentHash('x')).not.toBe(contentHash(null));
  });
});
