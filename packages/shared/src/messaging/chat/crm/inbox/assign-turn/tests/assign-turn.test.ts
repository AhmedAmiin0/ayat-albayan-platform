import { describe, expect, it } from 'vitest';
import { pickByTurn } from '../assign-turn';

const person = (id: string, lastAssignedAt: string | null, available = true) => ({
  id,
  available,
  lastAssignedAt,
});

describe('pickByTurn: whose turn the next chat is (auto-assign)', () => {
  it('nobody to pick from, or nobody available, picks none', () => {
    expect(pickByTurn([])).toBeNull();
    expect(pickByTurn([person('a', null, false), person('b', null, false)])).toBeNull();
  });

  it('someone never assigned goes first', () => {
    const picked = pickByTurn([person('a', '2026-12-18T08:00:00Z'), person('b', null)]);
    expect(picked?.id).toBe('b');
  });

  it('then whoever was assigned longest ago, read as instants (offsets count)', () => {
    const picked = pickByTurn([
      person('a', '2026-12-18T09:00:00Z'),
      person('b', '2026-12-18T11:30:00+03:00'),
      person('c', '2026-12-18T10:00:00Z'),
    ]);
    expect(picked?.id).toBe('b');
  });

  it('skips the unavailable even when their turn is oldest', () => {
    const picked = pickByTurn([person('a', null, false), person('b', '2026-12-18T09:00:00Z')]);
    expect(picked?.id).toBe('b');
  });

  it('breaks a tie by id ascending, whatever the input order', () => {
    const at = '2026-12-18T09:00:00Z';
    expect(pickByTurn([person('c', at), person('a', at), person('b', at)])?.id).toBe('a');
    expect(pickByTurn([person('b', null), person('a', null)])?.id).toBe('a');
  });

  it('an older turn wins over a smaller id', () => {
    const picked = pickByTurn([
      person('b', '2026-12-18T09:00:00Z'),
      person('a', '2026-12-18T10:00:00Z'),
    ]);
    expect(picked?.id).toBe('b');
  });

  it('keeps the first of two identical entries (stable)', () => {
    const first = { ...person('a', null), name: 'أولى' };
    expect(pickByTurn([first, { ...person('a', null), name: 'ثانية' }])).toBe(first);
  });

  it('keeps the candidate it was given and leaves the input untouched', () => {
    const input = [person('b', null), { ...person('a', null), name: 'هند' }];
    const copy = input.map((c) => ({ ...c }));
    expect(pickByTurn(input)).toBe(input[1]);
    expect(input).toEqual(copy);
  });
});
