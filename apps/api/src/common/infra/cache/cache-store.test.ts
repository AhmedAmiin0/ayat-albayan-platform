import { describe, expect, it } from 'vitest';
import { parseJson, parseStored } from '@/common/infra/cache/cache-store';

describe('parseJson', () => {
  it('reads JSON and turns anything else into a miss', () => {
    expect(parseJson('{"a":1}')).toEqual({ value: { a: 1 } });
    expect(parseJson('{broken')).toBeNull();
  });
});

describe('parseStored', () => {
  it('reads the value and when its load began', () => {
    expect(parseStored('{"at":5,"v":{"x":[1]}}')).toEqual({ at: 5, v: { x: [1] } });
    expect(parseStored('{"at":5,"v":null}')).toEqual({ at: 5, v: null });
  });

  it('reads a copy with no value, a text time or no object as a miss', () => {
    expect(parseStored('{"at":5}')).toBeNull();
    expect(parseStored('{"at":"5","v":1}')).toBeNull();
    expect(parseStored('7')).toBeNull();
    expect(parseStored('not json')).toBeNull();
  });
});
