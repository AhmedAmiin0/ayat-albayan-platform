import { randomUUID } from 'node:crypto';
import { userId, type Tx } from '../../core/rls';
import { USERS } from '../../core/users';
import { staffUser } from '../crm';
import { message } from '../crm-inbox/rows';
import { contactIdOf, guardian, lead } from './rows';

// One set of contacts for the visibility specs (migration 20261229000150).

export const LEAD = '+966500007963';
export const FAMILY = '+966500007964';
export const TEACHER_ONLY = '+966500007965';
export const MINE = '+966500007966';
export const THEIRS = '+966500007967';

export interface People {
  admin: string;
  sales: string;
  teacher: string;
  helper: string;
}

export interface Contacts {
  lead: string;
  family: string;
  teacherOnly: string;
  mine: string;
  theirs: string;
  bare: string;
}

/** A custom role on any base role with exactly these keys, held by the profile. */
export async function holdRole(
  tx: Tx,
  input: { profile: string; base: 'sales' | 'assistant'; keys: readonly string[] },
): Promise<void> {
  const [r] = await tx<{ id: string }[]>`insert into public.roles (key, name_ar, base_role)
    values (${`e2e-${randomUUID()}`}, 'دور تجريبي', ${input.base}::public.user_role)
    returning id`;
  if (!r) throw new Error('role not written');
  await tx`insert into public.role_permissions (role_id, permission)
    select ${r.id}, k from unnest(${[...input.keys]}::text[]) k`;
  await tx`update public.profiles set role_id = ${r.id} where id = ${input.profile}`;
}

/**
 * lead and family: unassigned chats; teacherOnly: a teacher's own number; mine: a lead whose chat
 * is the helper's; theirs: a lead whose chat is the salesperson's; bare: no chat at all.
 */
export async function contactsWorld(tx: Tx): Promise<{ people: People; ids: Contacts }> {
  const admin = await userId(tx, USERS.admin.email);
  const teacher = await userId(tx, USERS.teacher.email);
  const sales = await staffUser(tx, { tag: 'crm-contacts-sales', role: 'sales' });
  const helper = await staffUser(tx, { tag: 'crm-contacts-helper', role: 'assistant' });
  await lead(tx, { phone: LEAD });
  await guardian(tx, { phone: FAMILY, name: 'ولي أمر الظهور' });
  await tx`insert into public.teachers (display_name_ar, gender, phone_e164)
    values ('معلمة الظهور', 'female', ${TEACHER_ONLY})`;
  await message(tx, { phone: TEACHER_ONLY, direction: 'inbound' });
  await lead(tx, { phone: MINE });
  await lead(tx, { phone: THEIRS });
  const ids = {
    lead: await contactIdOf(tx, LEAD),
    family: await contactIdOf(tx, FAMILY),
    teacherOnly: await contactIdOf(tx, TEACHER_ONLY),
    mine: await contactIdOf(tx, MINE),
    theirs: await contactIdOf(tx, THEIRS),
    bare: await bareContact(tx, admin),
  };
  await tx`select public.crm_contacts_assign(${[ids.mine]}::uuid[], ${helper}::uuid,
    ${admin}::uuid, false)`;
  await tx`select public.crm_contacts_assign(${[ids.theirs]}::uuid[], ${sales}::uuid,
    ${admin}::uuid, false)`;
  return { people: { admin, sales, teacher, helper }, ids };
}

async function bareContact(tx: Tx, by: string): Promise<string> {
  const [c] = await tx<{ id: string }[]>`select public.crm_contacts_create('جهة بلا محادثة',
    null, ${by}::uuid, null) as id`;
  if (!c) throw new Error('contact not written');
  return c.id;
}
