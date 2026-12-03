import { describe, expect, it } from 'vitest';
import { pushHolders } from './push-holders.schemas';

describe('pushHolders: the other profiles holding a push token', () => {
  it('keeps each holder with its tokens', () => {
    const holder = { id: 'admin-2', push_tokens: ['t1', 't2'] };
    expect(pushHolders.parse([holder])).toEqual([holder]);
  });

  it('reads an answer with no data as no holders', () => {
    expect(pushHolders.parse(null)).toEqual([]);
  });

  it('rejects a holder without its tokens', () => {
    expect(() => pushHolders.parse([{ id: 'admin-2' }])).toThrow();
  });
});
