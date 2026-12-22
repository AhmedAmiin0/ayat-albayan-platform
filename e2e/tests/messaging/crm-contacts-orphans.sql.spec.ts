import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  contactIdOf,
  countsOf,
  guardian,
  lead,
  newField,
  newTag,
  tagsOf,
  valuesOf,
  visibleOf,
} from '../../support/messaging/crm-contacts/rows';
import { conversationOf } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Orphans» (migration 20261229000120): a lead whose number becomes a
// family's second number leaves its lead-only contact with no identity and no link. Its tags
// (union), values (the receiving contact's win), handles, chat with notes and merge history move
// to the family's contact, and it is marked emptied: out of the list and the counts. Rolled back.

const LEAD_PHONE = '+966500007941';
const MAIN = '+966500007942';

interface Orphan {
  admin: string;
  old: string;
  family: string;
  shared: string;
  own: string;
  kept: string;
  moved: string;
  merge: string;
}

/** The lead's contact with tags, values, a handle, a note and a merge row; the family apart. */
async function orphanWorld(tx: Tx): Promise<Orphan> {
  const admin = await userId(tx, USERS.admin.email);
  await lead(tx, { phone: LEAD_PHONE, name: 'عميل سابق' });
  const old = await contactIdOf(tx, LEAD_PHONE);
  await guardian(tx, { phone: MAIN, name: 'ولي أمر الجهات' });
  const family = await contactIdOf(tx, MAIN);
  const shared = await newTag(tx, 'e2e-contacts-orphan-shared');
  const own = await newTag(tx, 'e2e-contacts-orphan-own');
  const kept = await newField(tx, 'e2e-contacts-orphan-kept');
  const moved = await newField(tx, 'e2e-contacts-orphan-moved');
  await tx`insert into public.contact_tags (contact_id, tag_id) values
    (${old}, ${shared}), (${old}, ${own}), (${family}, ${shared})`;
  await tx`insert into public.contact_field_values (contact_id, field_id, value) values
    (${old}, ${kept}, 'قيمة العميل'), (${old}, ${moved}, 'قيمة منقولة'),
    (${family}, ${kept}, 'قيمة الأسرة')`;
  await tx`insert into public.contact_handles (contact_id, channel, handle)
    values (${old}, 'instagram', 'e2e.orphan.7941')`;
  const chat = await conversationOf(tx, LEAD_PHONE);
  await tx`insert into public.conversation_notes (conversation_id, author_id, body)
    values (${chat.id}, ${admin}, 'ملاحظة على العميل')`;
  const [m] = await tx<{ id: string }[]>`insert into public.contact_merges
    (kept_id, merged_id, merged_by, snapshot)
    values (${old}, gen_random_uuid(), ${admin}, '{}'::jsonb) returning id`;
  if (!m) throw new Error('merge row not written');
  return { admin, old, family, shared, own, kept, moved, merge: m.id };
}

const secondNumber = async (tx: Tx, family: string) =>
  tx`insert into public.guardian_phones (phone_e164, guardian_id)
    select ${LEAD_PHONE}, k.guardian_id from public.contacts k where k.id = ${family}`;

test.describe('crm contacts orphans (20261229000120)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("the old contact's tags, values, handle, chat and merges move to the family", async () => {
    await rolledBack(async (tx) => {
      const w = await orphanWorld(tx);
      await secondNumber(tx, w.family);
      expect(await contactIdOf(tx, LEAD_PHONE)).toBe(w.family);
      expect(await tagsOf(tx, w.family)).toEqual([w.shared, w.own].toSorted());
      expect(await valuesOf(tx, w.family)).toEqual({
        [w.kept]: 'قيمة الأسرة',
        [w.moved]: 'قيمة منقولة',
      });
      const [h] = await tx<{ contact_id: string }[]>`select contact_id
        from public.contact_handles where handle = 'e2e.orphan.7941'`;
      expect(h?.contact_id).toBe(w.family);
      const chat = await conversationOf(tx, LEAD_PHONE);
      const [c] = await tx<{ contact_id: string; notes: number }[]>`select c.contact_id,
          (select count(*)::int from public.conversation_notes n where n.conversation_id = c.id)
            as notes
        from public.conversations c where c.id = ${chat.id}`;
      expect(c).toEqual({ contact_id: w.family, notes: 1 });
      const [m] = await tx<{ kept_id: string }[]>`select kept_id from public.contact_merges
        where id = ${w.merge}`;
      expect(m?.kept_id).toBe(w.family);
    });
  });

  test('the family keeps the lead link and the old contact is emptied, never deleted', async () => {
    await rolledBack(async (tx) => {
      const w = await orphanWorld(tx);
      await secondNumber(tx, w.family);
      const [old] = await tx<{ emptied: boolean; linked: boolean }[]>`select
          emptied_at is not null as emptied,
          coalesce(lead_id, guardian_id, teacher_id) is not null as linked
        from public.contacts where id = ${w.old}`;
      expect(old).toEqual({ emptied: true, linked: false });
      const [f] = await tx<{ lead: boolean; guardian: boolean; name: string }[]>`select
          lead_id is not null as lead, guardian_id is not null as guardian, display_name as name
        from public.contacts where id = ${w.family}`;
      expect(f).toEqual({ lead: true, guardian: true, name: 'ولي أمر الجهات' });
    });
  });

  test('the emptied contact leaves crm_contacts_visible and the counts', async () => {
    await rolledBack(async (tx) => {
      const w = await orphanWorld(tx);
      const ids = [w.old, w.family];
      expect(await visibleOf(tx, { viewer: w.admin, ids })).toEqual(ids.toSorted());
      const before = await countsOf(tx, w.admin);
      await secondNumber(tx, w.family);
      expect(await visibleOf(tx, { viewer: w.admin, ids })).toEqual([w.family]);
      expect(await countsOf(tx, w.admin)).toEqual({
        all_count: before.all_count - 1,
        leads: before.leads - 1,
        guardians: before.guardians,
        unowned: before.unowned - 1,
      });
    });
  });
});
