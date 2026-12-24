import { describe, expect, it } from 'vitest';
import { staffKeys as keys, staffStaleKeys } from '..';

const ID = 'a1000000-0000-4000-8000-000000000001';

describe('staffStaleKeys: the one map from a staff event to its stale reads', () => {
  it('a changed person refreshes the people, the departments and the own page', () => {
    const payload = { member_id: ID };
    expect(staffStaleKeys({ kind: 'staff_member.changed', payload })).toEqual([
      keys.people(),
      keys.departments(),
      keys.me(),
    ]);
  });

  it('a changed paper leaves the departments alone', () => {
    const payload = { member_id: ID, paper_id: ID };
    expect(staffStaleKeys({ kind: 'staff_paper.changed', payload })).toEqual([
      keys.people(),
      keys.me(),
    ]);
  });

  it.each([
    ['another kind', { kind: 'contact.updated', payload: {} }],
    ['nothing', undefined],
  ])('%s refreshes nothing', (_label, payload) => {
    expect(staffStaleKeys(payload)).toEqual([]);
  });
});
