import { family, userId, type Tx } from '../../core/rls';
import { USERS } from '../../core/users';
import { staffUser } from '../crm';
import { conversationOf, message } from './rows';

// One set of chats for the crm_inbox_page specs. The messages are dated just after the
// transaction's now() so these chats lead the list whatever else the database holds.

export const LEAD = '+966500007821';
export const PUPIL = '+966500007822';
export const OTHER = '+966500007823';
export const ASSIGNED = '+966500007824';
/** The academy's own number: always hidden through p_hide. */
export const OWN = '+966500007825';
export const PHONES = [LEAD, PUPIL, OTHER, ASSIGNED, OWN] as const;

export interface World {
  admin: string;
  sales: string;
  teacher: string;
}

/**
 * LEAD: a lead owned by the salesperson; PUPIL: the family of the seed teacher's active student;
 * OTHER: assigned to the admin; ASSIGNED: assigned to the teacher; every chat pending.
 */
export async function inboxWorld(tx: Tx): Promise<World> {
  const admin = await userId(tx, USERS.admin.email);
  const teacher = await userId(tx, USERS.teacher.email);
  const sales = await staffUser(tx, { tag: 'crm-inbox-page', role: 'sales' });
  const [t] = await tx<
    { id: string }[]
  >`select id from public.teachers where profile_id = ${teacher}`;
  if (!t) throw new Error('seed teacher missing');
  await family(tx, { phone: PUPIL, teacherId: t.id, status: 'active' });
  await tx`insert into public.leads (phone_e164, name, assigned_to)
    values (${LEAD}, 'عميل المبيعات', ${sales})`;
  await message(tx, { phone: OWN, direction: 'inbound', ago: -60 });
  await message(tx, { phone: LEAD, direction: 'inbound', ago: -50 });
  await message(tx, { phone: PUPIL, direction: 'inbound', ago: -40 });
  await message(tx, { phone: OTHER, direction: 'inbound', ago: -30 });
  await message(tx, { phone: ASSIGNED, direction: 'inbound', ago: -20 });
  await assign(tx, { phone: OTHER, to: admin });
  await assign(tx, { phone: ASSIGNED, to: teacher });
  return { admin, sales, teacher };
}

export async function assign(tx: Tx, input: { phone: string; to: string }): Promise<void> {
  const { id } = await conversationOf(tx, input.phone);
  await tx`update public.conversations set assignee_id = ${input.to}, assigned_at = now()
    where id = ${id}`;
}
