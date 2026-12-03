import { describe, expect, it } from 'vitest';
import { MoneyFollowUps } from '@/modules/finance/subscriptions/money/money-follow-ups';
import { FollowUpEnv } from '@/modules/finance/subscriptions/money/follow-up.env';
import type { CommissionBell } from '@/modules/finance/subscriptions/money/commission-bell';
import type { LeadConversion } from '@/modules/finance/subscriptions/student-lifecycle/lead-conversion.repo';
import { StudentActivation } from '@/modules/finance/subscriptions/student-lifecycle/student-activation';
import type { StudentDeactivation } from '@/modules/finance/subscriptions/student-lifecycle/student-deactivation';
import type { StudentStatusRepo } from '@/modules/finance/subscriptions/student-lifecycle/student-status.repo';

interface Move {
  studentId: string;
  from: string;
  to: string;
}

/** An in-memory students table with the repo's compare-and-set move. */
function world(status: string) {
  const state = { status };
  const audits: { to: string; after: Record<string, unknown> }[] = [];
  const repo = {
    student: async () => ({ status: state.status, tz: 'Asia/Muscat' }),
    move: async (m: Move, a: { after: Record<string, unknown> }) => {
      if (state.status !== m.from) return false;
      state.status = m.to;
      audits.push({ to: m.to, after: a.after });
      return true;
    },
  };
  const activation = new StudentActivation(repo as unknown as StudentStatusRepo);
  const bell = { notify: async () => undefined } as unknown as CommissionBell;
  const env = new FollowUpEnv({} as StudentDeactivation, bell);
  const leads = { afterPackage: async () => undefined } as unknown as LeadConversion;
  return { state, audits, follow: new MoneyFollowUps(leads, activation, env) };
}
const IDS = { studentId: 's1', actorId: 'sales1' };

describe('a stopped student (churned) who gets a new package (AB-1092)', () => {
  it('stop → new unpaid package → pending_subscription → paid → active', async () => {
    const w = world('churned');
    await w.follow.after({ entity: 'subscriptions', entityId: 'sub2', action: 'create' }, IDS);
    expect(w.state.status).toBe('pending_subscription');
    expect(w.audits[0]?.after).toMatchObject({ via: 'package', from: 'churned', reason: 'package_created', subscription_id: 'sub2' });
    const paid = { entity: 'payments', entityId: 'p1', action: 'create', after: { kind: 'payment', amount: 78 } };
    await w.follow.after(paid, IDS);
    expect(w.state.status).toBe('active');
  });

  it('a second package, or a replay, moves nothing more', async () => {
    const w = world('churned');
    await w.follow.after({ entity: 'subscriptions', entityId: 'sub2', action: 'create' }, IDS);
    await w.follow.after({ entity: 'subscriptions', entityId: 'sub3', action: 'create' }, IDS);
    expect(w.state.status).toBe('pending_subscription');
    expect(w.audits).toHaveLength(1);
  });

  it('a payment alone never takes a stopped student off churned (an owed amount on the stopped course)', async () => {
    const w = world('churned');
    await w.follow.after({ entity: 'payments', entityId: 'p1', action: 'create', after: { kind: 'payment', amount: 10 } }, IDS);
    expect(w.state.status).toBe('churned');
  });

  it('a new package leaves every other status alone', async () => {
    for (const status of ['new', 'trial', 'pending_subscription', 'active', 'pending_renewal', 'expired', 'paused']) {
      const w = world(status);
      await w.follow.after({ entity: 'subscriptions', entityId: 'sub2', action: 'create' }, IDS);
      expect(w.state.status).toBe(status);
    }
  });
});
