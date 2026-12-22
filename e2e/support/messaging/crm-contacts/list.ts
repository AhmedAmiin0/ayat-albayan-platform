import { family, userId, type Tx } from '../../core/rls';
import { USERS } from '../../core/users';
import { staffUser } from '../crm';
import { message } from '../crm-inbox/rows';
import { contactIdOf, lead, newField, newTag } from './rows';

// One set of contacts for the crm_contacts_page specs. Their messages are dated just after the
// transaction's now(), so these contacts lead the newest-first list whatever else it holds.

export const SEARCHED = '+966500007970';
export const VALUED = '+966500007971';
export const FAMILY = '+966500007972';
export const TYPED = '+966500007973';

export interface ListWorld {
  admin: string;
  sales: string;
  tag: string;
  field: string;
  /** In list order: SEARCHED, VALUED, FAMILY, TYPED. */
  ids: string[];
}

/**
 * SEARCHED: a lead with a folded-name match, contacted, the tag and the salesperson's chat;
 * VALUED: a lead with the tag and the field value; FAMILY: a guardian with an active student and
 * an Instagram handle; TYPED: a contact typed in with a phone.
 */
export async function listWorld(tx: Tx): Promise<ListWorld> {
  const admin = await userId(tx, USERS.admin.email);
  const sales = await staffUser(tx, { tag: 'crm-contacts-page', role: 'sales' });
  const teacher = await userId(tx, USERS.teacher.email);
  const [t] = await tx<{ id: string }[]>`select id from public.teachers
    where profile_id = ${teacher}`;
  if (!t) throw new Error('seed teacher missing');
  const leadId = await lead(tx, { phone: SEARCHED, name: 'إختبارُ الجهات' });
  await tx`update public.leads set status = 'contacted' where id = ${leadId}`;
  await lead(tx, { phone: VALUED, name: 'عميل القيمة' });
  await family(tx, { phone: FAMILY, teacherId: t.id, status: 'active' });
  await tx`select public.crm_contacts_create('جهة مكتوبة', ${TYPED}, ${admin}::uuid, null)`;
  const phones = [SEARCHED, VALUED, FAMILY, TYPED];
  const ids = await Promise.all(phones.map(async (p) => contactIdOf(tx, p)));
  const fam = ids[2];
  await Promise.all(
    phones.map(async (phone, i) => message(tx, { phone, direction: 'inbound', ago: -50 + i * 10 })),
  );
  const tag = await newTag(tx, 'e2e-contacts-page');
  const field = await newField(tx, 'e2e-contacts-page');
  await tx`insert into public.contact_tags (contact_id, tag_id)
    select x, ${tag}::uuid from unnest(${ids.slice(0, 2)}::uuid[]) x`;
  await tx`insert into public.contact_field_values (contact_id, field_id, value)
    values (${ids[1] ?? null}, ${field}, 'قيمة البحث')`;
  await tx`insert into public.contact_handles (contact_id, channel, handle)
    values (${fam ?? null}, 'instagram', 'e2e.contacts.7972')`;
  await tx`select public.crm_contacts_assign(${ids.slice(0, 1)}::uuid[], ${sales}::uuid,
    ${admin}::uuid, false)`;
  return { admin, sales, tag, field, ids };
}
