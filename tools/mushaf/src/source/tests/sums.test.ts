import { describe, expect, it } from 'vitest';
import { assertPinned, parseSums, sha256Hex } from '../index.ts';

const bytes = new TextEncoder().encode('abc');
const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

describe('pinned checksums', () => {
  it('hashes bytes as sha256 hex', () => {
    expect(sha256Hex(bytes)).toBe(ABC);
  });

  it('reads sha256sum lines into name → hash', () => {
    const sums = parseSums(`${ABC}  abc.txt\n\n${'0'.repeat(64)}  b.ttf\n`);
    expect([...sums]).toEqual([
      ['abc.txt', ABC],
      ['b.ttf', '0'.repeat(64)],
    ]);
  });

  it('refuses a malformed line', () => {
    expect(() => parseSums('not a checksum line')).toThrow();
  });

  it('passes a file whose bytes match its pin', () => {
    const sums = new Map([['abc.txt', ABC]]);
    expect(() => assertPinned(sums, { name: 'abc.txt', bytes })).not.toThrow();
  });

  it('fails loudly on changed bytes or a missing pin', () => {
    const sums = new Map([['abc.txt', '1'.repeat(64)]]);
    expect(() => assertPinned(sums, { name: 'abc.txt', bytes })).toThrow(/not the pinned/);
    expect(() => assertPinned(new Map(), { name: 'x', bytes })).toThrow(/\(none\)/);
  });
});
