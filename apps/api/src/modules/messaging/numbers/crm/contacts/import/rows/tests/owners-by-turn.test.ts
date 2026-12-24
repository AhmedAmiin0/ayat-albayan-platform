import { describe, expect, it } from 'vitest';
import { ownersByTurn } from '@/modules/messaging/numbers/crm/contacts/import/rows';

const NOW = new Date('2026-12-20T08:00:00.000Z');
const A = 'a0000000-0000-4000-8000-00000000000a';
const B = 'a0000000-0000-4000-8000-00000000000b';
const people = [
  { id: A, available: true, lastAssignedAt: '2026-12-19T00:00:00.000Z' },
  { id: B, available: true, lastAssignedAt: null },
];

describe('ownersByTurn', () => {
  it('nobody, or the one person chosen, for every row', () => {
    const none = ownersByTurn({ rows: [1, 2], owner: { kind: 'none' }, people, serverNow: NOW });
    expect([...none]).toEqual([
      [1, null],
      [2, null],
    ]);
    const one = { kind: 'profile' as const, profile_id: A };
    expect([...ownersByTurn({ rows: [3], owner: one, people, serverNow: NOW })]).toEqual([[3, A]]);
  });

  it('«auto» goes by turns: never assigned first, then the oldest, spreading evenly', () => {
    const turns = ownersByTurn({
      rows: [1, 2, 3],
      owner: { kind: 'auto' },
      people,
      serverNow: NOW,
    });
    expect([...turns.values()]).toEqual([B, A, B]);
  });

  it('«auto» with nobody available leaves rows without an owner', () => {
    const away = people.map((p) => ({ ...p, available: false }));
    const turns = ownersByTurn({
      rows: [1],
      owner: { kind: 'auto' },
      people: away,
      serverNow: NOW,
    });
    expect(turns.get(1)).toBeNull();
  });
});
