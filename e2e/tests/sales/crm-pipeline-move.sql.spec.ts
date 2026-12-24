import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { code } from '../../support/sales/assistant';
import { lead } from '../../support/messaging/crm-contacts/rows';
import { statusOf } from '../../support/sales/crm-pipeline/rows';

// docs/77-crm-pipeline-plan «Races» (migration 20261230000120): crm_lead_move moves the status
// only while it is still `from` and writes the audit row in the same transaction; null when the
// row moved meanwhile; «converted» either way and a same-stage move are refused; a failing audit
// insert leaves the status as it was. Rolled back; database only.

const A = '+966500006201';

async function move(tx: Tx, input: { lead: string; from: string; to: string; actor: string }) {
  const [r] = await tx<{ s: string | null }[]>`select public.crm_lead_move(${input.lead}::uuid,
    ${input.from}::public.lead_status, ${input.to}::public.lead_status, ${input.actor}::uuid)::text
    as s`;
  return r?.s ?? null;
}

async function auditsOf(tx: Tx, lead: string) {
  return tx<{ after: Record<string, string> }[]>`select after from public.audit_log
    where entity = 'leads' and entity_id = ${lead} and action = 'status_change'`;
}

test.describe('crm_lead_move (20261230000120)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a move writes the status and one audit row with via pipeline', async () => {
    await rolledBack(async (tx) => {
      const actor = await userId(tx, USERS.admin.email);
      const id = await lead(tx, { phone: A });
      expect(await move(tx, { lead: id, from: 'new', to: 'contacted', actor })).toBe('contacted');
      expect(await statusOf(tx, id)).toBe('contacted');
      expect((await auditsOf(tx, id)).map((a) => a.after)).toEqual([
        { status: 'contacted', via: 'pipeline' },
      ]);
    });
  });

  test('a stale from changes nothing and writes no audit row', async () => {
    await rolledBack(async (tx) => {
      const actor = await userId(tx, USERS.admin.email);
      const id = await lead(tx, { phone: A });
      expect(await move(tx, { lead: id, from: 'contacted', to: 'lost', actor })).toBeNull();
      expect(await statusOf(tx, id)).toBe('new');
      expect(await auditsOf(tx, id)).toEqual([]);
    });
  });

  test('converted and a same-stage move are refused', async () => {
    await rolledBack(async (tx) => {
      const actor = await userId(tx, USERS.admin.email);
      const id = await lead(tx, { phone: A });
      for (const to of ['converted', 'new']) {
        expect(await code(tx, () => move(tx, { lead: id, from: 'new', to, actor }))).toBe('22023');
      }
      expect(await statusOf(tx, id)).toBe('new');
    });
  });

  test('a subscribed lead never leaves converted through the move', async () => {
    await rolledBack(async (tx) => {
      const actor = await userId(tx, USERS.admin.email);
      const id = await lead(tx, { phone: A });
      await tx`update public.leads set status = 'converted' where id = ${id}`;
      const refused = await code(tx, () =>
        move(tx, { lead: id, from: 'converted', to: 'contacted', actor }),
      );
      expect(refused).toBe('22023');
      expect(await statusOf(tx, id)).toBe('converted');
    });
  });

  test('a failing audit insert leaves the status as it was', async () => {
    await rolledBack(async (tx) => {
      const actor = await userId(tx, USERS.admin.email);
      const id = await lead(tx, { phone: A });
      await tx`alter table public.audit_log add constraint e2e_no_audit check (false) not valid`;
      const refused = await code(tx, () =>
        move(tx, { lead: id, from: 'new', to: 'contacted', actor }),
      );
      expect(refused).toBe('23514');
      expect(await statusOf(tx, id)).toBe('new');
    });
  });
});
