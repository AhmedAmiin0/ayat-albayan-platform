import { expect, test } from '@playwright/test';
import { as, rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { contactIdOf, lead, newTag } from '../../support/messaging/crm-contacts/rows';
import { holdRole } from '../../support/messaging/crm-contacts/world';

// docs/77-crm-contacts-plan (migrations 20261229000100, 110): signed-in reads. A contact's tags
// are read exactly when the contact is (sales: the numbers of my_sales_phones()); a saved view
// only by its owner; import rows only with contacts.import. Nobody signed in writes.

const MINE = '+966500007968';
const OTHER = '+966500007969';

const count = async (query: () => Promise<unknown[]>) => (await query()).length;

test.describe('crm contacts RLS (20261229000100, 110)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("sales read the tags of their own lead's contact only", async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'crm-contacts-rls', role: 'sales' });
      await lead(tx, { phone: MINE, owner: sales });
      await lead(tx, { phone: OTHER });
      const mine = await contactIdOf(tx, MINE);
      const tag = await newTag(tx, 'e2e-contacts-rls');
      await tx`insert into public.contact_tags (contact_id, tag_id)
        select id, ${tag}::uuid from public.contacts
        where id in (${mine}, ${await contactIdOf(tx, OTHER)})`;
      const read = () => tx<{ contact_id: string }[]>`select contact_id from public.contact_tags
        where tag_id = ${tag}`;
      expect((await as(tx, sales, read)).map((r) => r.contact_id)).toEqual([mine]);
      expect(await as(tx, admin, async () => count(read))).toBe(2);
      const write = tx.savepoint(() =>
        as(
          tx,
          admin,
          () => tx`insert into public.contact_tags (contact_id, tag_id)
          values (${mine}, ${tag})`,
        ),
      );
      await expect(write).rejects.toThrow(/permission denied/);
    });
  });

  test('a saved view is read by its owner only', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'crm-contacts-views', role: 'sales' });
      const rows = await tx<{ id: string; owner_id: string }[]>`insert into public.contact_views
        (owner_id, name) values (${admin}, 'عرض المدير'), (${sales}, 'عرض المبيعات')
        returning id, owner_id`;
      const ids = rows.map((r) => r.id);
      const read = () => tx<{ owner_id: string }[]>`select owner_id from public.contact_views
        where id = any (${ids}::uuid[])`;
      expect((await as(tx, sales, read)).map((r) => r.owner_id)).toEqual([sales]);
      expect((await as(tx, admin, read)).map((r) => r.owner_id)).toEqual([admin]);
    });
  });

  test('import rows are read only with contacts.import', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'crm-contacts-import-rls', role: 'sales' });
      // A role change is refused once a signed-in claim is set, so the importer is made first.
      const importer = await staffUser(tx, { tag: 'crm-contacts-importer', role: 'sales' });
      await holdRole(tx, { profile: importer, base: 'sales', keys: ['contacts.import'] });
      const [imp] = await tx<{ id: string }[]>`insert into public.contact_imports
        (created_by, file_name) values (${admin}, 'contacts.csv') returning id`;
      await tx`insert into public.contact_import_rows (import_id, row_no, cells)
        select ${imp?.id ?? null}::uuid, g, array['x'] from generate_series(1, 3) g`;
      const read = () => tx`select row_no from public.contact_import_rows
        where import_id = ${imp?.id ?? null}`;
      const imports = () => tx`select id from public.contact_imports where id = ${imp?.id ?? null}`;
      expect(await as(tx, admin, async () => count(read))).toBe(3);
      expect(await as(tx, sales, async () => count(read))).toBe(0);
      expect(await as(tx, sales, async () => count(imports))).toBe(0);
      expect(await as(tx, importer, async () => count(read))).toBe(3);
      expect(await as(tx, importer, async () => count(imports))).toBe(1);
    });
  });
});
