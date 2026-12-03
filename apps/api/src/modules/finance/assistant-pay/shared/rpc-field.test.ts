import { describe, expect, it } from 'vitest';
import { rpcField } from './rpc-field';

describe('rpcField', () => {
  it('reads a key of a plain object result', () => {
    expect(rpcField({ statement_id: 's1' }, 'statement_id')).toBe('s1');
  });

  it('reads undefined for a missing key', () => {
    expect(rpcField({ other: 1 }, 'changed')).toBeUndefined();
  });

  it.each([null, 'text', 3, true, ['statement_id']])('reads undefined from %j', (data) => {
    expect(rpcField(data, 'statement_id')).toBeUndefined();
  });
});
