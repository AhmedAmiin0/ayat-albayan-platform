import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  KEPT_PHONE,
  MERGED_PHONE,
  contactExists,
  merge,
  twoLeads,
} from '../../support/messaging/crm-contacts/merge';
import {
  contactIdOf,
  eventsOf,
  guardian,
  tagsOf,
  valuesOf,
} from '../../support/messaging/crm-contacts/rows';
import { message } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Merging» (migration 20261229000165): two families or two teachers are
// refused; two leads merge, the kept contact keeps its own lead and neither lead row changes; the
// merge is recorded with a snapshot before the merged row goes. Rolled back; database only.

const FAMILY_A = '+966500007955';
const FAMILY_B = '+966500007956';
const TEACHER_A = '+966500007957';
const TEACHER_B = '+966500007958';

const leadRows = async (tx: Tx, ids: readonly string[]) =>
  tx<{ row: unknown }[]>`select to_jsonb(l) as row from public.leads l
    where l.id = any (${[...ids]}::uuid[]) order by l.id`;

test.describe('crm contacts merge (20261229000165)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('two families and two teachers are refused, and both contacts stay', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      await guardian(tx, { phone: FAMILY_A, name: 'ولي أمر أول' });
      await guardian(tx, { phone: FAMILY_B, name: 'ولي أمر ثان' });
      const [a, b] = [await contactIdOf(tx, FAMILY_A), await contactIdOf(tx, FAMILY_B)];
      expect(await merge(tx, { kept: a, merged: b, by })).toBe('two_guardians');
      await tx`insert into public.teachers (display_name_ar, gender, phone_e164) values
        ('معلمة أولى', 'female', ${TEACHER_A}), ('معلمة ثانية', 'female', ${TEACHER_B})`;
      await message(tx, { phone: TEACHER_A, direction: 'inbound' });
      await message(tx, { phone: TEACHER_B, direction: 'inbound' });
      const [c, d] = [await contactIdOf(tx, TEACHER_A), await contactIdOf(tx, TEACHER_B)];
      expect(await merge(tx, { kept: c, merged: d, by })).toBe('two_teachers');
      const kept = await Promise.all([a, b, c, d].map(async (id) => contactExists(tx, id)));
      expect(kept).toEqual([true, true, true, true]);
      expect(await merge(tx, { kept: a, merged: a, by })).toBe('same');
    });
  });

  test('two leads merge: the kept keeps its lead, both lead rows are unchanged', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const p = await twoLeads(tx);
      const before = await leadRows(tx, [p.keptLead, p.mergedLead]);
      expect(await merge(tx, { kept: p.kept, merged: p.merged, by })).toBe('merged');
      expect(await leadRows(tx, [p.keptLead, p.mergedLead])).toEqual(before);
      expect(await contactExists(tx, p.merged)).toBe(false);
      const [k] = await tx<{ lead_id: string; display_name: string }[]>`select lead_id,
        display_name from public.contacts where id = ${p.kept}`;
      expect(k).toEqual({ lead_id: p.keptLead, display_name: 'عميل يبقى' });
      expect(await contactIdOf(tx, MERGED_PHONE)).toBe(p.kept);
      expect(await contactIdOf(tx, KEPT_PHONE)).toBe(p.kept);
      const [chat] = await tx<{ contact_id: string }[]>`select contact_id
        from public.conversations where channel = 'whatsapp' and external_id = ${MERGED_PHONE}`;
      expect(chat?.contact_id).toBe(p.kept);
      expect(await tagsOf(tx, p.kept)).toEqual([p.tag]);
      expect(await valuesOf(tx, p.kept)).toEqual({ [p.field]: 'قيمة الباقي' });
      const [h] = await tx<{ contact_id: string }[]>`select contact_id
        from public.contact_handles where handle = 'e2e.merge.7960'`;
      expect(h?.contact_id).toBe(p.kept);
      const told = await eventsOf(tx, {
        kind: 'contact.merged',
        payload: { contact_id: p.kept, merged_id: p.merged },
      });
      expect(told).toHaveLength(1);
    });
  });

  test('contact_merges records who, the merged lead and a snapshot of the merged contact', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const p = await twoLeads(tx);
      await merge(tx, { kept: p.kept, merged: p.merged, by });
      const rows = await tx<
        {
          kept_id: string;
          merged_lead_id: string;
          merged_by: string;
          snapshot: Record<string, unknown>;
        }[]
      >`select kept_id, merged_lead_id, merged_by, snapshot from public.contact_merges
        where merged_id = ${p.merged}`;
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        kept_id: p.kept,
        merged_lead_id: p.mergedLead,
        merged_by: by,
      });
      expect(rows[0]?.snapshot).toMatchObject({
        contact: { id: p.merged, lead_id: p.mergedLead },
        tags: [p.tag],
        values: { [p.field]: 'قيمة المدمج' },
        handles: [{ channel: 'messenger', handle: 'e2e.merge.7960' }],
        identities: [{ channel: 'whatsapp', external_id: MERGED_PHONE }],
      });
    });
  });
});
