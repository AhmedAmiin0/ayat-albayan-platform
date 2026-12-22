import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { applyChunk, handleContact, newImport } from '../../support/messaging/crm-contacts/import';

// docs/77-crm-contacts-plan (migration 20261229000170): a row's own number decides, also when no
// contact holds it yet (a teacher's number never falls through to a handle); the academy's own
// numbers are never written as contacts, for any importer; the match tells whether a contact
// has an owner (no turn under fill). Rolled back; database only, nothing sent.

const TEACHER = '+966500007981';
const ACADEMY = '+966500007982';
const OWNED = '+966500007983';
const HANDLE = 'e2e.own.7981';
const IG = [{ channel: 'instagram' as const, handle: HANDLE }];

const handlesOf = async (tx: Tx, contact: string): Promise<string[]> => {
  const rows = await tx<{ handle: string }[]>`select handle from public.contact_handles
    where contact_id = ${contact} order by handle`;
  return rows.map((r) => r.handle);
};

const identities = async (tx: Tx, phone: string): Promise<string[]> => {
  const rows = await tx<{ id: string }[]>`select contact_id as id from public.contact_identities
    where channel = 'whatsapp' and external_id = ${phone}`;
  return rows.map((r) => r.id);
};

const reasonOf = async (tx: Tx, id: string): Promise<string | null> => {
  const [r] = await tx<{ reason: string | null }[]>`select reason from public.contact_import_rows
    where import_id = ${id} and row_no = 1`;
  return r?.reason ?? null;
};

test.describe('crm contacts import: own numbers (20261229000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("a teacher's number with a handle-only contact's handle leaves that contact", async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'crm-import-own-sales', role: 'sales' });
      await tx`insert into public.teachers (display_name_ar, gender, phone_e164)
        values ('معلمة الرقم', 'female', ${TEACHER})`;
      const bare = await handleContact(tx, { handle: HANDLE, phone: null, by: admin });
      const theirs = await newImport(tx, { by: sales, rule: 'fill', rows: 1 });
      const row = { row_no: 1, phone: TEACHER, handles: IG, note: 'ن' };
      const [skipped] = await applyChunk(tx, { id: theirs, rows: [row], by: sales });
      expect(skipped).toEqual({ row_no: 1, state: 'skipped', contact_id: null });
      expect(await reasonOf(tx, theirs)).toBe('teacher_only');
      const mine = await newImport(tx, { by: admin, rule: 'fill', rows: 1 });
      const [made] = await applyChunk(tx, { id: mine, rows: [row], by: admin });
      expect(made?.state).toBe('created');
      expect(made?.contact_id).not.toBe(bare);
      expect(await identities(tx, TEACHER)).toEqual([made?.contact_id]);
      expect(await handlesOf(tx, bare)).toEqual([HANDLE]);
    });
  });

  test('an academy number is invalid for every importer, in the match and the run', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'crm-import-own-sales2', role: 'sales' });
      await tx`insert into public.wa_numbers (label, purpose, phone_number_id, display_phone_e164)
        values ('رقم الأكاديمية', 'chat', 'e2e_own_7982', ${ACADEMY})`;
      for (const by of [sales, admin]) {
        const [m] = await tx<{ own: boolean; contact: string | null }[]>`select
            own_number as own, contact_id as contact
          from public.crm_contacts_import_match(${[ACADEMY]}::text[], '[]'::jsonb, ${by}::uuid)`;
        expect(m).toEqual({ own: true, contact: null });
        const id = await newImport(tx, { by, rule: 'replace', rows: 1 });
        const [r] = await applyChunk(tx, { id, rows: [{ row_no: 1, phone: ACADEMY }], by });
        expect(r).toEqual({ row_no: 1, state: 'invalid', contact_id: null });
        expect(await reasonOf(tx, id)).toBe('academy_number');
      }
      expect(await identities(tx, ACADEMY)).toEqual([]);
    });
  });

  test('the match tells whether any chat of the contact has an owner', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await tx`select public.crm_contacts_create('مملوك', ${OWNED}::text, ${admin}::uuid,
        ${admin}::uuid)`;
      const [m] = await tx<{ owner: boolean }[]>`select has_owner as owner
        from public.crm_contacts_import_match(${[OWNED]}::text[], '[]'::jsonb, ${admin}::uuid)`;
      expect(m?.owner).toBe(true);
    });
  });
});
