import { describe, expect, it } from 'vitest';
import { grownAnswer } from '.';

describe('grownAnswer', () => {
  it('adds a key to every object, also inside lists', () => {
    expect(grownAnswer({ id: 'a', rows: [{ n: 1 }], head: { ok: true } })).toEqual({
      id: 'a',
      rows: [{ n: 1, later: 1 }],
      head: { ok: true, later: 1 },
      later: 1,
    });
  });

  it('leaves plain values, null and the maps named as closed', () => {
    expect(grownAnswer([1, 'a', null])).toEqual([1, 'a', null]);
    expect(grownAnswer({ totals: { held: 1 }, at: null }, ['totals'])).toEqual({
      totals: { held: 1 },
      at: null,
      later: 1,
    });
  });

  it('does not touch the answer it was given', () => {
    const answer = { rows: [{ n: 1 }] };
    grownAnswer(answer);
    expect(answer).toEqual({ rows: [{ n: 1 }] });
  });
});
