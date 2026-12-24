import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  applyChunk,
  finishImport,
  nameOf,
  newImport,
  typedContact,
} from '../../support/messaging/crm-contacts/import';
import { contactIdOf, lead, newField, valuesOf } from '../../support/messaging/crm-contacts/rows';

// docs/77-crm-contacts-plan «Import» duplicate rules (migration 20261229000170): «fill» completes
// only what is missing, «replace» replaces contact-owned values but never the name an official
// record gives, «skip» leaves the contact as it was. Rolled back; database only.

const FILLED = '+966500007977';
const OFFICIAL = '+966500007978';
const OWNED = '+966500007979';
const SKIPPED = '+966500007980';

test.describe('crm contacts import rules (20261229000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('fill completes the missing name and value and keeps the existing value', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const [kept, added] = [
        await newField(tx, 'e2e-import-kept'),
        await newField(tx, 'e2e-import-added'),
      ];
      const contact = await typedContact(tx, { phone: FILLED, name: null, by, field: kept });
      const id = await newImport(tx, { by, rule: 'fill', rows: 1 });
      const values = { [kept]: 'قيمة جديدة', [added]: 'قيمة ناقصة' };
      const [r] = await applyChunk(tx, {
        id,
        rows: [{ row_no: 1, phone: FILLED, name: 'اسم من الملف', values }],
        by,
      });
      expect(r).toEqual({ row_no: 1, state: 'completed', contact_id: contact });
      expect(await valuesOf(tx, contact)).toEqual({ [kept]: 'قيمة قديمة', [added]: 'قيمة ناقصة' });
      expect(await nameOf(tx, contact)).toBe('اسم من الملف');
    });
  });

  test('replace replaces contact-owned values and names, never an official name', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const field = await newField(tx, 'e2e-import-replace');
      const leadId = await lead(tx, { phone: OFFICIAL, name: 'عميل رسمي' });
      const official = await contactIdOf(tx, OFFICIAL);
      await tx`insert into public.contact_field_values (contact_id, field_id, value)
        values (${official}, ${field}, 'قيمة قديمة')`;
      const owned = await typedContact(tx, { phone: OWNED, name: 'اسم قديم', by, field });
      const id = await newImport(tx, { by, rule: 'replace', rows: 2 });
      const values = { [field]: 'قيمة جديدة' };
      const applied = await applyChunk(tx, {
        id,
        rows: [
          { row_no: 1, phone: OFFICIAL, name: 'اسم آخر', values },
          { row_no: 2, phone: OWNED, name: 'اسم مستبدل', values },
        ],
        by,
      });
      expect(applied.map((r) => r.state)).toEqual(['replaced', 'replaced']);
      expect(await nameOf(tx, official)).toBe('عميل رسمي');
      expect(await nameOf(tx, owned)).toBe('اسم مستبدل');
      expect(await valuesOf(tx, official)).toEqual(values);
      expect(await valuesOf(tx, owned)).toEqual(values);
      const [l] = await tx<{ name: string }[]>`select name from public.leads where id = ${leadId}`;
      expect(l?.name).toBe('عميل رسمي');
    });
  });

  test('skip leaves the existing contact as it was', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const field = await newField(tx, 'e2e-import-skip');
      const contact = await typedContact(tx, { phone: SKIPPED, name: 'اسم باق', by, field });
      const id = await newImport(tx, { by, rule: 'skip', rows: 1 });
      const [r] = await applyChunk(tx, {
        id,
        rows: [{ row_no: 1, phone: SKIPPED, name: 'اسم آخر', values: { [field]: 'جديدة' } }],
        by,
      });
      expect(r).toEqual({ row_no: 1, state: 'skipped', contact_id: contact });
      const [row] = await tx<{ reason: string }[]>`select reason from public.contact_import_rows
        where import_id = ${id} and row_no = 1`;
      expect(row?.reason).toBe('exists');
      const totals = await finishImport(tx, { id, status: 'finished' });
      expect(totals).toMatchObject({ skipped: 1, exists: 1 });
      expect(await valuesOf(tx, contact)).toEqual({ [field]: 'قيمة قديمة' });
      expect(await nameOf(tx, contact)).toBe('اسم باق');
    });
  });
});
