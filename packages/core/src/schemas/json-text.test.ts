import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { jsonText } from './json-text';

describe('jsonText: JSON text decoded, then checked by the schema', () => {
  const pair = jsonText(z.object({ a: z.number() }));

  it('decodes text that matches the schema', () => {
    expect(pair.parse('{"a":1}')).toEqual({ a: 1 });
  });

  it('rejects valid JSON of another shape', () => {
    expect(pair.safeParse('{"a":"x"}').success).toBe(false);
  });

  it('throws on text that is not JSON', () => {
    expect(() => pair.parse('{')).toThrow(SyntaxError);
  });
});
