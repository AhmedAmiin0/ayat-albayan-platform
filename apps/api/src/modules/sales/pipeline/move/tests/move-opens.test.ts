import { describe, expect, it } from 'vitest';
import { moveOpens } from '@/modules/sales/pipeline/move/move-opens';

// docs/77-crm-pipeline-plan «What an action opens»: no card whose lead has a family ever opens a
// new-student wizard; every action needs inbox.read (no_number), the wizard booking.write too.

const admin = { base: 'admin' as const, inbox: true, booking: true };
const sales = { base: 'sales' as const, inbox: true, booking: false };

describe('moveOpens', () => {
  it.each([
    { role: 'admin', reason: 'book_trial', viewer: admin, opens: 'wizard' },
    { role: 'admin', reason: 'subscribe', viewer: admin, opens: 'wizard' },
    { role: 'sales', reason: 'book_trial', viewer: sales, opens: 'register' },
    { role: 'sales', reason: 'subscribe', viewer: sales, opens: 'chat' },
  ] as const)('no family, $role, $reason', ({ reason, viewer, opens }) => {
    expect(moveOpens({ reason, family: 'none', viewer })).toEqual({
      kind: 'action',
      reason,
      opens,
    });
  });

  it.each([admin, sales])('a family opens the chat for both actions (%o)', (viewer) => {
    for (const reason of ['book_trial', 'subscribe'] as const)
      expect(moveOpens({ reason, family: 'family', viewer })).toEqual({
        kind: 'action',
        reason,
        opens: 'chat',
      });
  });

  it('refuses every action without inbox.read: no number', () => {
    for (const viewer of [
      { ...admin, inbox: false },
      { ...sales, inbox: false },
    ])
      for (const family of ['none', 'family'] as const)
        expect(moveOpens({ reason: 'subscribe', family, viewer })).toEqual({
          kind: 'refused',
          reason: 'no_number',
          opens: null,
        });
  });

  it('refuses the wizard without booking.write: no right; the chat needs no such key', () => {
    const noBooking = { ...admin, booking: false };
    expect(moveOpens({ reason: 'book_trial', family: 'none', viewer: noBooking })).toEqual({
      kind: 'refused',
      reason: 'no_right',
      opens: null,
    });
    expect(moveOpens({ reason: 'book_trial', family: 'family', viewer: noBooking }).opens).toBe(
      'chat',
    );
  });
});
