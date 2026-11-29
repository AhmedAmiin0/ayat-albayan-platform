import { describe, expect, it } from 'vitest';
import { callsQueryText } from './calls-query.schemas';

describe('callsQueryText', () => {
  it('keeps every query value as sent, even one the strict parse rejects', () => {
    const query = { limit: 'not-a-number', status: ['a', 'b'] };
    expect(callsQueryText.parse(query)).toEqual(query);
  });

  it('accepts an empty query', () => {
    expect(callsQueryText.parse({})).toEqual({});
  });

  it('rejects a value that is not an object', () => {
    expect(callsQueryText.safeParse('limit=1').success).toBe(false);
  });
});
