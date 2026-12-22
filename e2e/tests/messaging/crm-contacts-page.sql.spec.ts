import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import {
  contactsPage,
  contactsSeen,
  type ContactsQuery,
} from '../../support/messaging/crm-contacts/page';
import { listWorld, type ListWorld } from '../../support/messaging/crm-contacts/list';
import { contactIdOf, guardian } from '../../support/messaging/crm-contacts/rows';

const RANKED_FAMILY = '+966500007914';

// docs/77-crm-contacts-plan «Read path» (migration 20261229000150): crm_contacts_page filters by
// tag, channel, stage, owner, a field value, a built-in view and a search (folded name, a handle
// with or without «@», digits of a number), and pages by keyset, newest contact first, with one
// row past the limit. A family's stage is its best student's status, all eight ranked. Rolled
// back; database only.

type Filters = Omit<ContactsQuery, 'viewer' | 'view'> & { view?: ContactsQuery['view'] };

const seen = (tx: Tx, w: ListWorld, q: Filters) =>
  contactsSeen(tx, { query: { viewer: w.admin, view: 'all', ...q }, ids: w.ids });

test.describe('crm_contacts_page filters and keyset (20261229000150)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('tag, channel, stage, owner and field filters', async () => {
    await rolledBack(async (tx) => {
      const w = await listWorld(tx);
      const [searched, valued, fam] = w.ids;
      expect(await seen(tx, w, {})).toEqual(w.ids);
      expect(await seen(tx, w, { tag: w.tag })).toEqual([searched, valued]);
      expect(await seen(tx, w, { channel: 'instagram' })).toEqual([fam]);
      expect(await seen(tx, w, { channel: 'whatsapp' })).toEqual(w.ids);
      expect(await seen(tx, w, { stage: 'lead:contacted' })).toEqual([searched]);
      expect(await seen(tx, w, { stage: 'lead:new' })).toEqual([valued]);
      expect(await seen(tx, w, { stage: 'student:active' })).toEqual([fam]);
      expect(await seen(tx, w, { owner: w.sales })).toEqual([searched]);
      expect(await seen(tx, w, { field: w.field })).toEqual([valued]);
      expect(await seen(tx, w, { field: w.field, fieldValue: 'قيمة البحث' })).toEqual([valued]);
      expect(await seen(tx, w, { field: w.field, fieldValue: 'غيرها' })).toEqual([]);
    });
  });

  test('the built-in views: leads, guardians and unowned', async () => {
    await rolledBack(async (tx) => {
      const w = await listWorld(tx);
      const [searched, valued, fam, typed] = w.ids;
      expect(await seen(tx, w, { view: 'leads' })).toEqual([searched, valued]);
      expect(await seen(tx, w, { view: 'guardians' })).toEqual([fam]);
      expect(await seen(tx, w, { view: 'unowned' })).toEqual([valued, fam, typed]);
      const unknown = tx.savepoint(
        (sp) => sp`select * from public.crm_contacts_page(${w.admin}::uuid, 'everyone', null,
          null, null, null, null, null, null, null, null, null, 10)`,
      );
      await expect(unknown).rejects.toThrow(/unknown view/);
    });
  });

  test('search by the folded Arabic name, a handle without «@», and digits', async () => {
    await rolledBack(async (tx) => {
      const w = await listWorld(tx);
      const [searched, , fam, typed] = w.ids;
      expect(await seen(tx, w, { search: 'اختبار الجهات' })).toEqual([searched]);
      expect(await seen(tx, w, { search: '@E2E.Contacts.7972' })).toEqual([fam]);
      expect(await seen(tx, w, { search: 'contacts.79' })).toEqual([fam]);
      expect(await seen(tx, w, { search: '500007973', digits: '500007973' })).toEqual([typed]);
      expect(await seen(tx, w, { search: 'لا يطابق شيئا' })).toEqual([]);
    });
  });

  test('pages by keyset with one row past the limit, without a gap or a repeat', async () => {
    await rolledBack(async (tx) => {
      const w = await listWorld(tx);
      const first = await contactsPage(tx, { viewer: w.admin, view: 'all', limit: 2 });
      expect(first).toHaveLength(3);
      expect(first.map((r) => r.contact_id)).toEqual(w.ids.slice(0, 3));
      const last = first[1];
      if (!last) throw new Error('no second row');
      const after = { at: last.last_contact_at, id: last.contact_id };
      const next = await contactsPage(tx, { viewer: w.admin, view: 'all', limit: 2, after });
      expect(next.slice(0, 2).map((r) => r.contact_id)).toEqual(w.ids.slice(2, 4));
      expect(next.map((r) => r.contact_id)).not.toContain(w.ids[1]);
    });
  });

  test("a family's stage ranks all eight student statuses", async () => {
    await rolledBack(async (tx) => {
      const w = await listWorld(tx);
      const g = await guardian(tx, { phone: RANKED_FAMILY, name: 'أسرة بثلاثة طلاب' });
      const contact = await contactIdOf(tx, RANKED_FAMILY);
      await tx`insert into public.students (guardian_id, name, name_normalized, tz, status)
        select ${g}::uuid, 'طالب ' || s, 'طالب ' || s, 'Asia/Riyadh', s::public.student_status
        from unnest(array['expired', 'new', 'pending_renewal']) s`;
      const stage = async () =>
        (await contactsPage(tx, { viewer: w.admin, view: 'guardians' })).find(
          (r) => r.contact_id === contact,
        )?.stage;
      expect(await stage()).toBe('student:pending_renewal');
      await tx`update public.students set status = 'paused'
        where guardian_id = ${g} and status = 'pending_renewal'`;
      expect(await stage()).toBe('student:new');
    });
  });
});
