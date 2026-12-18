import { expect, test } from '@playwright/test';
import { family, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { conversationOf, message } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-inbox-plan (migration 20261224000140, crm_inbox_assign_queue): auto-assign takes
// only pending, unassigned WhatsApp chats of leads that are not a family, newest family message
// first, each with its lead's enabled owner. Rolled back; database only, nothing is sent.

const OWNED = '+966500007931';
const FREE = '+966500007932';
const OWNER_OFF = '+966500007933';
const PUPIL = '+966500007934';
const STRANGER = '+966500007935';
const ANSWERED = '+966500007936';
const TAKEN = '+966500007937';
const PHONES = [OWNED, FREE, OWNER_OFF, PUPIL, STRANGER, ANSWERED, TAKEN];

interface Queued {
  conversation_id: string;
  owner_id: string | null;
}

async function lead(tx: Tx, input: { phone: string; owner: string | null; ago: number }) {
  await tx`insert into public.leads (phone_e164, name, assigned_to)
    values (${input.phone}, 'عميل', ${input.owner})`;
  await message(tx, { phone: input.phone, direction: 'inbound', ago: input.ago });
}

async function chats(tx: Tx): Promise<{ owner: string; admin: string }> {
  const owner = await staffUser(tx, { tag: 'crm-inbox-assign', role: 'sales' });
  const off = await staffUser(tx, { tag: 'crm-inbox-assign-off', role: 'sales' });
  const admin = await userId(tx, USERS.admin.email);
  const teacher = await userId(tx, USERS.teacher.email);
  const [t] = await tx<{ id: string }[]>`select id from public.teachers
    where profile_id = ${teacher}`;
  if (!t) throw new Error('seed teacher missing');
  await lead(tx, { phone: FREE, owner: null, ago: -50 });
  await lead(tx, { phone: OWNED, owner, ago: -40 });
  await lead(tx, { phone: OWNER_OFF, owner: off, ago: -30 });
  await tx`update public.profiles set disabled_at = now() where id = ${off}`;
  await family(tx, { phone: PUPIL, teacherId: t.id, status: 'active' });
  await message(tx, { phone: PUPIL, direction: 'inbound', ago: -60 });
  await message(tx, { phone: STRANGER, direction: 'inbound', ago: -60 });
  await lead(tx, { phone: ANSWERED, owner: null, ago: -60 });
  await message(tx, { phone: ANSWERED, direction: 'outbound', ago: -61, by: admin });
  await lead(tx, { phone: TAKEN, owner: null, ago: -60 });
  const { id } = await conversationOf(tx, TAKEN);
  await tx`select public.crm_inbox_claim(${id}, ${admin})`;
  return { owner, admin };
}

test.describe('crm inbox auto-assign queue (20261224000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('only pending unassigned lead chats, newest first, each with its enabled owner', async () => {
    await rolledBack(async (tx) => {
      const { owner } = await chats(tx);
      const ids = new Map(
        await Promise.all(PHONES.map(async (p) => [(await conversationOf(tx, p)).id, p] as const)),
      );
      const queue = await tx<Queued[]>`select conversation_id, owner_id
        from public.crm_inbox_assign_queue(100)`;
      const ours = queue
        .filter((q) => ids.has(q.conversation_id))
        .map((q) => [ids.get(q.conversation_id), q.owner_id]);
      expect(ours).toEqual([
        [FREE, null],
        [OWNED, owner],
        [OWNER_OFF, null],
      ]);
    });
  });

  test('the queue is bounded and reads through its partial index', async () => {
    await rolledBack(async (tx) => {
      await chats(tx);
      expect(await tx`select 1 from public.crm_inbox_assign_queue(1)`).toHaveLength(1);
      await tx`set local enable_seqscan = off`;
      const plan = await tx<{ 'QUERY PLAN': string }[]>`explain
        select c.id, p.id from public.conversations c
        join public.contacts k on k.id = c.contact_id
        join public.leads l on l.id = k.lead_id
        left join public.profiles p on p.id = l.assigned_to and p.disabled_at is null
        left join public.thread_summaries s on s.phone_e164::text = c.external_id
        where c.status = 'pending' and c.assignee_id is null and c.channel = 'whatsapp'
          and k.guardian_id is null and k.teacher_id is null
        order by s.last_inbound_at desc nulls last, c.id desc limit 50`;
      const text = plan.map((r) => r['QUERY PLAN']).join('\n');
      console.log(`crm_inbox_assign_queue filter plan:\n${text}`);
      expect(text).toMatch(/conversations_(auto_assign|status_assignee)_idx/);
    });
  });
});
