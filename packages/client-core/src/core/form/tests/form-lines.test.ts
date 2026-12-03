import { describe, expect, it } from 'vitest';
import { formLines } from '..';

const text = (issues: readonly unknown[]) => (issues.length > 0 ? `${issues.length}` : undefined);

describe('formLines', () => {
  it('reads one line per path of the form part, in order', () => {
    const errors = { '': [{ message: 'a' }], nickname: [{ message: 'b' }, { message: 'c' }] };
    expect(formLines(errors, text)).toEqual(['1', '2']);
  });

  it('drops a path that reads no text', () => {
    expect(formLines({ '': [] }, text)).toEqual([]);
  });

  it.each([undefined, 'error', { '': 'not a list' }])('reads no line from %o', (errors) => {
    expect(formLines(errors, text)).toEqual([]);
  });
});
