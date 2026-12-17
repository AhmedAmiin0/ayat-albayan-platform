import { describe, expect, it } from 'vitest';
import { MUSHAF_MESSAGE_MAX_BYTES, mushafMessage, type MushafMessage } from '..';

// Every field is ASCII, so the JSON length is its byte length.
const bytes = (m: MushafMessage): number => JSON.stringify(m).length;

const LARGEST: MushafMessage[] = [
  { t: 'open', on: true, p: 604 },
  { t: 'goto', p: 604 },
  { t: 'follow', on: false },
  { t: 'mark', w: '2:282:128', k: 'mistake' },
  { t: 'unmark', w: '2:282:128' },
  { t: 'shade', a: '2:286', on: false },
  { t: 'point', w: '2:282:128' },
  { t: 'perm', student: false },
  { t: 'sync-request' },
];

describe('mushaf messages', () => {
  it('keeps every live message within the byte budget', () => {
    LARGEST.forEach((m) => expect(bytes(m)).toBeLessThanOrEqual(MUSHAF_MESSAGE_MAX_BYTES));
  });

  it('parses each kind and rejects unknown fields, kinds and keys', () => {
    expect(mushafMessage.safeParse({ t: 'mark', w: '1:1:1', k: 'tajweed' }).success).toBe(true);
    expect(mushafMessage.safeParse({ t: 'point', w: null }).success).toBe(true);
    expect(mushafMessage.safeParse({ t: 'mark', w: '1:1:1', k: 'praise' }).success).toBe(false);
    expect(mushafMessage.safeParse({ t: 'mark', w: '1:1:1', k: 'note', by: 'x' }).success).toBe(false);
    expect(mushafMessage.safeParse({ t: 'goto', p: 605 }).success).toBe(false);
    expect(mushafMessage.safeParse({ t: 'erase' }).success).toBe(false);
  });

  it('parses a sync with marks and shades', () => {
    const sync = { t: 'sync', first: true, on: true, p: 2, f: true, st: false, m: [['2:1:1', 'note']], sh: ['2:2'] };
    expect(mushafMessage.safeParse(sync).success).toBe(true);
  });
});
