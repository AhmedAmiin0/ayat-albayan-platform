import { describe, expect, it } from 'vitest';
import { lockOf } from '@/modules/sales/pipeline/move/lock';

// docs/77-crm-pipeline-plan «Who sees and moves»: while ownership is enforced a sales viewer moves
// only her own leads (leads.assigned_to); the admin is never locked.

const ME = 'a1000000-0000-4000-8000-000000000001';
const HER = 'a1000000-0000-4000-8000-000000000002';

describe('lockOf', () => {
  it('never locks the admin, enforced or not', () => {
    for (const assignedTo of [null, ME, HER])
      expect(lockOf({ base: 'admin', enforced: true, assignedTo, viewer: ME })).toBeNull();
  });

  it('locks nobody while ownership is not enforced', () => {
    expect(lockOf({ base: 'sales', enforced: false, assignedTo: HER, viewer: ME })).toBeNull();
  });

  it('while enforced: her own lead is open, another’s and an unowned one are locked', () => {
    const base = 'sales' as const;
    expect(lockOf({ base, enforced: true, assignedTo: ME, viewer: ME })).toBeNull();
    expect(lockOf({ base, enforced: true, assignedTo: HER, viewer: ME })).toBe('other_owner');
    expect(lockOf({ base, enforced: true, assignedTo: null, viewer: ME })).toBe('no_owner');
  });
});
