import { describe, expect, it, vi } from 'vitest';
import { fieldSetter } from './field-setter';

describe('fieldSetter', () => {
  it('writes one field over the newest values and clears the problem shown', () => {
    let values = { note: 'a', pages: 1 };
    const clear = vi.fn();
    const set = fieldSetter<typeof values>((next) => (values = next(values)), clear);
    set('note', 'b');
    set('pages', 2);
    expect(values).toEqual({ note: 'b', pages: 2 });
    expect(clear).toHaveBeenCalledTimes(2);
  });
});
