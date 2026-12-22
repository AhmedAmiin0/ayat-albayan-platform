import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import {
  applyChunk,
  finishImport,
  handleContact,
  newImport,
} from '../../support/messaging/crm-contacts/import';
import { contactIdOf } from '../../support/messaging/crm-contacts/rows';
import { conversationOf } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-review 2.7, 2.9-2.11 (migration 20261229000170): a known number decides,
// a handle matches only a row with no number or a holder with none; a handle-only contact gets
// the row's new number with its chat; a row with no chat keeps no note; a teacher-only number
// is skipped for an importer who is not the admin. Rolled back; database only.

const HELD = '+966500007920';
const NEW_PHONE = '+966500007921';
const GIVEN = '+966500007922';
const TEACHER = '+966500007924';
const IG = (handle: string) => [{ channel: 'instagram' as const, handle }];

const chatsOf = async (tx: Tx, contact: string): Promise<number> => {
  const [r] = await tx<{ n: number }[]>`select count(*)::int as n from public.conversations
    where contact_id = ${contact}`;
  return r?.n ?? 0;
};

test.describe('crm contacts import match (20261229000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('two different phones are two people; a row with no number joins the handle', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const held = await handleContact(tx, { handle: 'e2e.match.7920', phone: HELD, by });
      const id = await newImport(tx, { by, rule: 'fill', rows: 2 });
      const rows = [
        { row_no: 1, phone: NEW_PHONE, handles: IG('e2e.match.7920') },
        { row_no: 2, name: 'بلا رقم', handles: IG('e2e.match.7920') },
      ];
      const [made, joined] = await applyChunk(tx, { id, rows, by });
      expect(made).toMatchObject({ state: 'created' });
      expect(made?.contact_id).not.toBe(held);
      expect(await contactIdOf(tx, NEW_PHONE)).toBe(made?.contact_id);
      expect(joined).toEqual({ row_no: 2, state: 'completed', contact_id: held });
      const [h] = await tx<{ contact_id: string }[]>`select contact_id
        from public.contact_handles where handle = 'e2e.match.7920'`;
      expect(h?.contact_id).toBe(held);
    });
  });

  test('a handle-only contact gets the new number, its chat, the owner and the note', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const bare = await handleContact(tx, { handle: 'e2e.match.7922', phone: null, by });
      const id = await newImport(tx, { by, rule: 'fill', rows: 1 });
      const row = { row_no: 1, phone: GIVEN, handles: IG('e2e.match.7922'), owner: by, note: 'ن' };
      const [r] = await applyChunk(tx, { id, rows: [row], by });
      expect(r).toEqual({ row_no: 1, state: 'completed', contact_id: bare });
      expect(await contactIdOf(tx, GIVEN)).toBe(bare);
      const chat = await conversationOf(tx, GIVEN);
      expect(chat).toMatchObject({ status: 'closed', assignee_id: by });
      const notes = await tx<{ body: string }[]>`select body from public.conversation_notes
        where conversation_id = ${chat.id}`;
      expect(notes).toEqual([{ body: 'ن' }]);
    });
  });

  test('a row that ends with no chat keeps no note and is counted', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const id = await newImport(tx, { by, rule: 'fill', rows: 1 });
      const row = { row_no: 1, handles: IG('e2e.match.7923'), owner: by, note: 'تضيع' };
      const [r] = await applyChunk(tx, { id, rows: [row], by });
      expect(r?.state).toBe('created');
      expect(await chatsOf(tx, r?.contact_id ?? '')).toBe(0);
      const [kept] = await tx<{ reason: string | null }[]>`select reason
        from public.contact_import_rows where import_id = ${id} and row_no = 1`;
      expect(kept?.reason).toBe('no_chat');
      expect(await finishImport(tx, { id, status: 'finished' })).toMatchObject({ no_phone: 1 });
    });
  });

  test('a teacher-only number is skipped unless the admin imports it', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'crm-import-sales', role: 'sales' });
      await tx`insert into public.teachers (display_name_ar, gender, phone_e164)
        values ('معلمة الاستيراد', 'female', ${TEACHER})`;
      const match = async (by: string) =>
        tx<{ key: string; refused: boolean }[]>`select key, refused
          from public.crm_contacts_import_match(${[TEACHER]}::text[], '[]'::jsonb, ${by}::uuid)`;
      expect(await match(sales)).toEqual([{ key: `phone:${TEACHER}`, refused: true }]);
      expect(await match(admin)).toEqual([{ key: `phone:${TEACHER}`, refused: false }]);
      const theirs = await newImport(tx, { by: sales, rule: 'fill', rows: 1 });
      const [skipped] = await applyChunk(tx, {
        id: theirs,
        rows: [{ row_no: 1, phone: TEACHER }],
        by: sales,
      });
      expect(skipped).toEqual({ row_no: 1, state: 'skipped', contact_id: null });
      const [gone] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.contact_identities where external_id = ${TEACHER}`;
      expect(gone?.n).toBe(0);
      const mine = await newImport(tx, { by: admin, rule: 'fill', rows: 1 });
      const [made] = await applyChunk(tx, {
        id: mine,
        rows: [{ row_no: 1, phone: TEACHER }],
        by: admin,
      });
      expect(made?.state).toBe('created');
    });
  });
});
