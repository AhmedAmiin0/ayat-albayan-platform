import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  applyChunk,
  finishImport,
  newImport,
  type ImportRow,
} from '../../support/messaging/crm-contacts/import';
import { contactIdOf, eventsOf, newTag, rowCount } from '../../support/messaging/crm-contacts/rows';
import { conversationOf } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Import» (migration 20261229000170): a chunk applied twice adds
// nothing twice; a note becomes an internal note by the importer with no mention and no bell; the
// finish reports the counts and tells contact.import_finished once. Nothing is sent and no lead or
// family is made. Rolled back; database only.

const NEW_A = '+966500007975';
const NEW_B = '+966500007976';
const NOTED = '+966500007981';

const contactsFor = async (tx: Tx, phones: readonly string[]) => {
  const [r] = await tx<{ n: number }[]>`select count(distinct contact_id)::int as n
    from public.contact_identities
    where channel = 'whatsapp' and external_id = any (${[...phones]}::text[])`;
  return r?.n;
};

test.describe('crm contacts import apply (20261229000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a chunk applied twice adds nothing twice', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const tag = await newTag(tx, 'e2e-contacts-import');
      const id = await newImport(tx, { by, rule: 'fill', rows: 3, invalid: [3] });
      const rows: ImportRow[] = [
        { row_no: 1, phone: NEW_A, name: 'جهة مستوردة', tag_ids: [tag] },
        {
          row_no: 2,
          phone: NEW_B,
          tag_ids: [tag],
          handles: [{ channel: 'instagram', handle: 'e2e.import.7976' }],
        },
        { row_no: 3, phone: '+966500007999', name: 'صف مرفوض' },
      ];
      const leads = await rowCount(tx, 'leads');
      const first = await applyChunk(tx, { id, rows, by });
      const again = await applyChunk(tx, { id, rows, by });
      expect(first.map((r) => r.state)).toEqual(['created', 'created', 'invalid']);
      expect(again).toEqual(first);
      expect(await contactsFor(tx, [NEW_A, NEW_B, '+966500007999'])).toBe(2);
      const [tags] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.contact_tags where tag_id = ${tag}`;
      expect(tags?.n).toBe(2);
      const told = await eventsOf(tx, { kind: 'contact.tag_added', payload: { tag_id: tag } });
      expect(told).toHaveLength(2);
      expect(await rowCount(tx, 'leads')).toBe(leads);
      expect((await conversationOf(tx, NEW_A)).status).toBe('closed');
      const [sent] = await tx<{ n: number }[]>`select count(*)::int as n from public.messages
        where phone_e164 = any (${[NEW_A, NEW_B]}::text[])`;
      expect(sent?.n).toBe(0);
    });
  });

  test('a note becomes an internal note by the importer, with no mention and no bell', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const id = await newImport(tx, { by, rule: 'fill', rows: 1 });
      const bells = await rowCount(tx, 'push_notifications');
      await applyChunk(tx, { id, rows: [{ row_no: 1, phone: NOTED, note: 'ملاحظة مستوردة' }], by });
      const chat = await conversationOf(tx, NOTED);
      const notes = await tx<{ author_id: string; body: string; mentions: string[] }[]>`
        select author_id, body, mentions from public.conversation_notes
        where conversation_id = ${chat.id}`;
      expect(notes).toEqual([{ author_id: by, body: 'ملاحظة مستوردة', mentions: [] }]);
      expect(await rowCount(tx, 'push_notifications')).toBe(bells);
      expect(await contactIdOf(tx, NOTED)).toBeTruthy();
    });
  });

  test('the finish counts the rows and tells contact.import_finished once', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const id = await newImport(tx, { by, rule: 'fill', rows: 3, invalid: [3] });
      await applyChunk(tx, { id, rows: [{ row_no: 1, phone: NEW_A }], by });
      const totals = { rows: 3, created: 1, completed: 0, replaced: 0, skipped: 0, exists: 0 };
      const finish = () => finishImport(tx, { id, status: 'finished' });
      expect(await finish()).toEqual({ ...totals, invalid: 1, pending: 1, no_phone: 0 });
      expect(await finish()).toEqual({ ...totals, invalid: 1, pending: 1, no_phone: 0 });
      const told = await eventsOf(tx, {
        kind: 'contact.import_finished',
        payload: { import_id: id },
      });
      expect(told).toHaveLength(1);
      const [imp] = await tx<{ status: string; finished: boolean }[]>`select status,
        finished_at is not null as finished from public.contact_imports where id = ${id}`;
      expect(imp).toEqual({ status: 'finished', finished: true });
    });
  });

  test('a failed run keeps its totals, tells, and is told again when resumed', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const id = await newImport(tx, { by, rule: 'fill', rows: 2 });
      await applyChunk(tx, { id, rows: [{ row_no: 1, phone: NEW_A }], by });
      expect(await finishImport(tx, { id, status: 'failed' })).toMatchObject({ pending: 1 });
      const [failed] = await tx<{ status: string; created: number }[]>`select status,
        (totals ->> 'created')::int as created from public.contact_imports where id = ${id}`;
      expect(failed).toEqual({ status: 'failed', created: 1 });
      await tx`update public.contact_imports set status = 'running',
        started_at = now() + interval '1 minute' where id = ${id}`;
      await applyChunk(tx, { id, rows: [{ row_no: 2, phone: NEW_B }], by });
      expect(await finishImport(tx, { id, status: 'finished' })).toMatchObject({
        created: 2,
        pending: 0,
      });
      const told = await eventsOf(tx, {
        kind: 'contact.import_finished',
        payload: { import_id: id },
      });
      expect(told).toHaveLength(2);
    });
  });
});
