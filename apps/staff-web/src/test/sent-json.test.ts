import { describe, expect, it } from 'vitest';
import { sentJson } from './sent-json';

describe('sentJson', () => {
  it('parses a string body', () => {
    expect(sentJson({ body: '{"a":1}' })).toEqual({ a: 1 });
  });

  it('throws when the body is missing or not a string', () => {
    expect(() => sentJson(undefined)).toThrow();
    expect(() => sentJson({ body: new Blob() })).toThrow();
  });
});
