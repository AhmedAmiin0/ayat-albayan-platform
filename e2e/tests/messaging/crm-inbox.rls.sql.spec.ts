import { expect, test } from '@playwright/test';
import { as, family, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';

// docs/77-crm-inbox-plan (migration 20261224000100): notes and read marks are read like messages.
// The admin reads all; sales the chats of my_sales_phones(); a teacher no note and no one else's
// read mark (teachers go through the API); a profile its own read marks. Nobody signed in writes.

const MINE = '+966500007831';
const OTHER = '+966500007832';
const PUPIL = '+966500007833';
const PHONES = [MINE, OTHER, PUPIL];

interface Seen {
  notes: number;
  reads: number;
}

/** Counted by conversation ids read first as the owner: a teacher cannot read conversations. */
const seen = async (tx: Tx, ids: readonly string[]): Promise<Seen> => {
  const [r] = await tx<Seen[]>`select
    (select count(*)::int from public.conversation_notes
      where conversation_id = any (${[...ids]}::uuid[])) as notes,
    (select count(*)::int from public.conversation_reads
      where conversation_id = any (${[...ids]}::uuid[])) as reads`;
  if (!r) throw new Error('no row');
  return r;
};

interface People {
  admin: string;
  sales: string;
  teacher: string;
  ids: string[];
}

async function world(tx: Tx): Promise<People> {
  const admin = await userId(tx, USERS.admin.email);
  const teacher = await userId(tx, USERS.teacher.email);
  const sales = await staffUser(tx, { tag: 'crm-inbox-rls', role: 'sales' });
  const [t] = await tx<
    { id: string }[]
  >`select id from public.teachers where profile_id = ${teacher}`;
  await family(tx, { phone: PUPIL, teacherId: t?.id ?? '', status: 'active' });
  await tx`insert into public.leads (phone_e164, name, assigned_to)
    values (${MINE}, 'عميل المبيعات', ${sales})`;
  await tx`insert into public.messages (direction, phone_e164, body)
    select 'inbound', p, 'x' from unnest(${PHONES}::text[]) p`;
  await tx`insert into public.conversation_notes (conversation_id, author_id, body)
    select c.id, ${admin}, 'ملاحظة داخلية' from public.conversations c
    where c.channel = 'whatsapp' and c.external_id = any (${PHONES}::text[])`;
  await tx`insert into public.conversation_reads (profile_id, conversation_id, last_read_at)
    select ${admin}, c.id, now() from public.conversations c
    where c.channel = 'whatsapp' and c.external_id = any (${PHONES}::text[])`;
  const rows = await tx<{ id: string }[]>`select id from public.conversations
    where channel = 'whatsapp' and external_id = any (${PHONES}::text[])`;
  return { admin, sales, teacher, ids: rows.map((r) => r.id) };
}

test.describe('crm inbox notes and reads RLS (20261224000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('admin reads all; sales their chats only; a teacher no note and no other read', async () => {
    await rolledBack(async (tx) => {
      const p = await world(tx);
      expect(await as(tx, p.admin, () => seen(tx, p.ids))).toEqual({ notes: 3, reads: 3 });
      expect(await as(tx, p.sales, () => seen(tx, p.ids))).toEqual({ notes: 1, reads: 1 });
      expect(await as(tx, p.teacher, () => seen(tx, p.ids))).toEqual({ notes: 0, reads: 0 });
    });
  });

  test('a profile reads its own read marks, and only those', async () => {
    await rolledBack(async (tx) => {
      const p = await world(tx);
      await tx`insert into public.conversation_reads (profile_id, conversation_id, last_read_at)
        select ${p.teacher}, c.id, now() from public.conversations c
        where c.channel = 'whatsapp' and c.external_id = ${PUPIL}`;
      expect(await as(tx, p.teacher, () => seen(tx, p.ids))).toEqual({ notes: 0, reads: 1 });
    });
  });

  test('nobody signed in writes a note or a read mark', async () => {
    await rolledBack(async (tx) => {
      const p = await world(tx);
      const [c] = await tx<{ id: string }[]>`select id from public.conversations
        where channel = 'whatsapp' and external_id = ${MINE}`;
      const note = tx.savepoint(() =>
        as(
          tx,
          p.admin,
          () => tx`insert into public.conversation_notes
          (conversation_id, author_id, body) values (${c?.id ?? null}, ${p.admin}, 'x')`,
        ),
      );
      await expect(note).rejects.toThrow(/permission denied/);
      const read = tx.savepoint(() =>
        as(
          tx,
          p.sales,
          () => tx`insert into public.conversation_reads
          (profile_id, conversation_id, last_read_at) values (${p.sales}, ${c?.id ?? null}, now())`,
        ),
      );
      await expect(read).rejects.toThrow(/permission denied/);
    });
  });
});
