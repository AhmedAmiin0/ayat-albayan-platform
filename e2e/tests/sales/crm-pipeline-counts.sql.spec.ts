import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { contactIdOf, guardian, lead } from '../../support/messaging/crm-contacts/rows';
import { cardsOf, child, subscription, teacherId } from '../../support/sales/crm-pipeline/rows';

// docs/77-crm-pipeline-plan «Counts and paging», «Who is on the board» (migration 20270102000100):
// a stage's count equals its rows for every owner filter; the list pages by (last_at, id) with
// equal times across a page edge; a merged lead is marked «another number», a lead with no
// contact or whose contact has no lead is not; both leads of one subscribed family say so.

const P = (n: number): string => `+9665000061${String(n).padStart(2, '0')}`;

test.describe('crm pipeline counts, paging and marks (20270102000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('each count equals the rows of its stage, for all, mine, none and a person', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'pipeline-counts', role: 'sales' });
      for (const n of [1, 2, 3, 4, 5]) await lead(tx, { phone: P(n) });
      await tx`update public.leads set status = 'contacted' where phone_e164 in (${P(4)}, ${P(5)})`;
      await tx`update public.conversations set assignee_id = ${sales}
        where channel = 'whatsapp' and external_id in (${P(1)}, ${P(4)})`;
      const filters = [
        { mode: 'all' as const },
        { mode: 'mine' as const },
        { mode: 'none' as const },
        { mode: 'person' as const, owner: sales },
      ];
      for (const f of filters) {
        // The board shows ten cards a stage and counts them all: other specs leave leads too.
        const viewer = f.mode === 'mine' ? sales : admin;
        const rows = await cardsOf(tx, { viewer, ...f, limit: 100 });
        for (const stage of new Set(rows.map((r) => r.status))) {
          const inStage = rows.filter((r) => r.status === stage);
          expect(inStage.every((r) => r.stage_count === inStage.length)).toBe(true);
        }
        expect(rows.length).toBeGreaterThan(0);
      }
      const mineOnly = await cardsOf(tx, { viewer: sales, mode: 'mine' });
      expect(mineOnly.map((r) => r.phone).sort()).toEqual([P(1), P(4)]);
    });
  });

  test('the list pages by time then id, with equal times across the page edge', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      for (const n of [11, 12, 13, 14, 15]) await lead(tx, { phone: P(n) });
      await tx`update public.leads set status = 'lost', last_inbound_at = '2026-12-01T10:00Z'
        where phone_e164 like '+96650000611%'`;
      const seen: string[] = [];
      let after: { at: string | null; id: string | null } = { at: null, id: null };
      for (let page = 0; page < 5; page += 1) {
        const rows = await cardsOf(tx, { viewer: admin, stage: 'lost', limit: 2, after });
        const mine = rows.slice(0, 2);
        seen.push(...mine.map((r) => r.lead_id));
        const last = mine.at(-1);
        if (rows.length <= 2 || !last) break;
        after = { at: last.last_at, id: last.lead_id };
      }
      const all = await cardsOf(tx, { viewer: admin, stage: 'lost', limit: 100 });
      expect(seen).toEqual(all.map((r) => r.lead_id));
      expect(new Set(seen).size).toBe(seen.length);
    });
  });

  test('a merged lead is marked, its partner is not; no contact or no lead means no mark', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const kept = await lead(tx, { phone: P(21) });
      const merged = await lead(tx, { phone: P(22) });
      const lone = await lead(tx, { phone: P(23) });
      await tx`select public.crm_contacts_merge(${await contactIdOf(tx, P(21))}::uuid,
        ${await contactIdOf(tx, P(22))}::uuid, ${admin}::uuid)`;
      await tx`delete from public.contact_identities where external_id = ${P(23)}`;
      const rows = await cardsOf(tx, { viewer: admin, limit: 100 });
      const mark = (id: string) => rows.find((r) => r.lead_id === id)?.other_lead;
      expect([mark(kept), mark(merged), mark(lone)]).toEqual([false, true, false]);
    });
  });

  test('both leads of one subscribed family say family and subscribed', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const g = await guardian(tx, { phone: P(31), name: 'ولي أمر المسار' });
      await tx`insert into public.guardian_phones (phone_e164, guardian_id) values (${P(32)}, ${g})`;
      const one = await lead(tx, { phone: P(31) });
      const two = await lead(tx, { phone: P(32) });
      const s = await child(tx, { guardian: g, teacher: await teacherId(tx, P(33)) });
      const before = await cardsOf(tx, { viewer: admin, limit: 100 });
      expect(before.find((r) => r.lead_id === one)).toMatchObject({ family: 'family' });
      expect(before.find((r) => r.lead_id === one)?.subscribed).toBe(false);
      await subscription(tx, { student: s, status: 'active' });
      const rows = await cardsOf(tx, { viewer: admin, limit: 100 });
      for (const id of [one, two])
        expect(rows.find((r) => r.lead_id === id)).toMatchObject({
          family: 'family',
          subscribed: true,
        });
      const teacher = await lead(tx, { phone: P(33) });
      const all = await cardsOf(tx, { viewer: admin, limit: 100 });
      expect(all.find((r) => r.lead_id === teacher)?.family).toBe('teacher');
    });
  });
});
