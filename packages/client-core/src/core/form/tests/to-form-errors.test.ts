import { describe, expect, it } from 'vitest';
import { toFormErrors } from '../to-form-errors';

const placed = (name: string) => name === 'a';

describe('toFormErrors', () => {
  it('no issue is a passed check', () => {
    expect(toFormErrors([], placed)).toBeUndefined();
  });

  it('keeps every issue of a field, in order', () => {
    const issues = [
      { path: 'a', message: 'one' },
      { path: 'b', message: 'two' },
      { path: 'a', message: 'three' },
    ];
    expect(toFormErrors(issues, placed)).toEqual({
      fields: { a: [issues[0], issues[2]] },
      form: { b: [issues[1]] },
    });
  });

  it("a root issue never asks for a field named ''", () => {
    expect(toFormErrors([{ path: '', message: 'x' }], () => true)).toEqual({
      fields: {},
      form: { '': [{ path: '', message: 'x' }] },
    });
  });
});
