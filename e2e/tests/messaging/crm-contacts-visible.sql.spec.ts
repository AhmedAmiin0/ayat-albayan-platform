import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { contactsSeen } from '../../support/messaging/crm-contacts/page';
import { contactIdOf, countsOf, lead, visibleOf } from '../../support/messaging/crm-contacts/rows';

const OWN = '+966500007915';
import { contactsWorld, holdRole } from '../../support/messaging/crm-contacts/world';

// docs/77-crm-contacts-plan «Who sees whom» (migration 20261229000150): contacts.read is needed;
// the admin sees everyone; others see the contacts whose chats they may see by the inbox rule, a
// contact with no chat only when they see every chat, never a teacher-only contact; the teacher
// role sees nothing whatever its keys say; ids slipped in that are not visible are not returned;
// a contact on one of the academy's own numbers is nobody's, as in the inbox.
// Rolled back; database only.

/** Postgres orders uuids as their lower-case text: a plain string comparison. */
const byId = (ids: readonly string[]) => [...ids].sort((a, b) => (a < b ? -1 : 1));

test.describe('crm contacts visibility (20261229000150)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the admin sees every contact, the teacher-only one and the one with no chat too', async () => {
    await rolledBack(async (tx) => {
      const { people, ids } = await contactsWorld(tx);
      const all = Object.values(ids);
      expect(await visibleOf(tx, { viewer: people.admin, ids: all })).toEqual(byId(all));
      const page = await contactsSeen(tx, {
        query: { viewer: people.admin, view: 'all' },
        ids: all,
      });
      expect(byId(page)).toEqual(byId(all));
    });
  });

  test('sales see lead and family contacts and the chat-less one, never a teacher-only one', async () => {
    await rolledBack(async (tx) => {
      const { people, ids } = await contactsWorld(tx);
      const seen = [ids.lead, ids.family, ids.mine, ids.theirs, ids.bare];
      const all = Object.values(ids);
      expect(await visibleOf(tx, { viewer: people.sales, ids: all })).toEqual(byId(seen));
      const page = await contactsSeen(tx, {
        query: { viewer: people.sales, view: 'all' },
        ids: all,
      });
      expect(byId(page)).toEqual(byId(seen));
      const slipped = [ids.lead, ids.teacherOnly];
      expect(await visibleOf(tx, { viewer: people.sales, ids: slipped })).toEqual([ids.lead]);
    });
  });

  test('the teacher sees nothing, even with contacts.read on the teacher role', async () => {
    await rolledBack(async (tx) => {
      const { people, ids } = await contactsWorld(tx);
      await tx`insert into public.role_permissions (role_id, permission)
        select r.id, 'contacts.read' from public.roles r where r.is_system and r.key = 'teacher'
        on conflict do nothing`;
      expect(await visibleOf(tx, { viewer: people.teacher, ids: Object.values(ids) })).toEqual([]);
      const page = await contactsSeen(tx, {
        query: { viewer: people.teacher, view: 'all' },
        ids: Object.values(ids),
      });
      expect(page).toEqual([]);
      expect(await countsOf(tx, people.teacher)).toEqual({
        all_count: 0,
        leads: 0,
        guardians: 0,
        unowned: 0,
      });
    });
  });

  test('a custom role without contacts.read sees nothing, whatever inbox keys it holds', async () => {
    await rolledBack(async (tx) => {
      const { people, ids } = await contactsWorld(tx);
      await holdRole(tx, {
        profile: people.sales,
        base: 'sales',
        keys: ['inbox.read', 'inbox.read_all', 'inbox.claim'],
      });
      expect(await visibleOf(tx, { viewer: people.sales, ids: Object.values(ids) })).toEqual([]);
      expect((await countsOf(tx, people.sales)).all_count).toBe(0);
    });
  });

  test('a helper role sees its own chats, and the unassigned ones only with inbox.claim', async () => {
    await rolledBack(async (tx) => {
      const { people, ids } = await contactsWorld(tx);
      const all = Object.values(ids);
      const viewer = people.helper;
      await holdRole(tx, {
        profile: viewer,
        base: 'assistant',
        keys: ['contacts.read', 'inbox.read', 'inbox.claim'],
      });
      expect(await visibleOf(tx, { viewer, ids: all })).toEqual(
        byId([ids.lead, ids.family, ids.mine]),
      );
      await holdRole(tx, {
        profile: viewer,
        base: 'assistant',
        keys: ['contacts.read', 'inbox.read'],
      });
      expect(await visibleOf(tx, { viewer, ids: all })).toEqual([ids.mine]);
      await holdRole(tx, { profile: viewer, base: 'assistant', keys: ['contacts.read'] });
      expect(await visibleOf(tx, { viewer, ids: all })).toEqual([]);
    });
  });

  test('a chat-less contact counts for sales, and a teacher-only one does not', async () => {
    await rolledBack(async (tx) => {
      const { people } = await contactsWorld(tx);
      const before = await countsOf(tx, people.sales);
      const admin = await countsOf(tx, people.admin);
      await tx`insert into public.contacts (display_name) values ('جهة إضافية')`;
      await tx`with t as (insert into public.teachers (display_name_ar, gender)
          values ('معلمة بلا رقم', 'female') returning id)
        insert into public.contacts (teacher_id) select id from t`;
      const after = await countsOf(tx, people.sales);
      expect(after.all_count).toBe(before.all_count + 1);
      expect(after.unowned).toBe(before.unowned + 1);
      expect((await countsOf(tx, people.admin)).all_count).toBe(admin.all_count + 2);
    });
  });

  test("a contact on one of the academy's own numbers is listed for nobody", async () => {
    await rolledBack(async (tx) => {
      const { people } = await contactsWorld(tx);
      await lead(tx, { phone: OWN, name: 'رقم الأكاديمية' });
      const own = await contactIdOf(tx, OWN);
      expect(await visibleOf(tx, { viewer: people.admin, ids: [own] })).toEqual([own]);
      const before = await countsOf(tx, people.admin);
      await tx`insert into public.wa_numbers (label, purpose, phone_number_id, display_phone_e164)
        values ('e2e contacts own', 'chat', 'e2e-contacts-own', ${OWN})`;
      expect(await visibleOf(tx, { viewer: people.admin, ids: [own] })).toEqual([]);
      expect(await visibleOf(tx, { viewer: people.sales, ids: [own] })).toEqual([]);
      expect((await countsOf(tx, people.admin)).all_count).toBe(before.all_count - 1);
    });
  });
});
