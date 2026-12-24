import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  KEPT_PHONE,
  MERGED_PHONE,
  identityGaps,
  merge,
  twoLeads,
} from '../../support/messaging/crm-contacts/merge';
import {
  contactIdOf,
  eventsOf,
  guardian,
  lead,
  tagsOf,
} from '../../support/messaging/crm-contacts/rows';

// docs/77-crm-contacts-plan «Orphans», «Merging» and «Official records win» (migrations
// 20261229000120, 130, 162): a second family on a merged lead's number gets its own contact; a
// merged person's number joining a family brings the whole person; a student's own number
// follows them to another family; a renamed guardian's contact takes the new name. Rolled back;
// database only, nothing is sent.

const LEAD_PHONE = '+966500007982';
const FAMILY_A = '+966500007983';
const FAMILY_B = '+966500007984';
const STUDENT_PHONE = '+966500007985';

const guardianOf = async (tx: Tx, contact: string): Promise<string | null> => {
  const [c] = await tx<{ g: string | null }[]>`select guardian_id as g from public.contacts
    where id = ${contact}`;
  return c?.g ?? null;
};

const familyContact = async (tx: Tx, phone: string, name: string) => {
  const id = await guardian(tx, { phone, name });
  return { id, contact: await contactIdOf(tx, phone) };
};

test.describe('crm contacts across families (20261229000120, 130, 162)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a new guardian on a merged lead number gets a contact of its own', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const a = await familyContact(tx, FAMILY_A, 'أسرة أولى');
      await lead(tx, { phone: LEAD_PHONE, name: 'عميل يصير أسرة' });
      expect(
        await merge(tx, { kept: a.contact, merged: await contactIdOf(tx, LEAD_PHONE), by }),
      ).toBe('merged');
      const gaps = await identityGaps(tx);
      const b = await guardian(tx, { phone: LEAD_PHONE, name: 'أسرة ثانية' });
      const mine = await contactIdOf(tx, LEAD_PHONE);
      expect(mine).not.toBe(a.contact);
      expect(await guardianOf(tx, mine)).toBe(b);
      expect(await guardianOf(tx, a.contact)).toBe(a.id);
      expect(await identityGaps(tx)).toBe(gaps);
    });
  });

  for (const phone of [KEPT_PHONE, MERGED_PHONE])
    test(`a merged person's number ${phone} joins a family whole`, async () => {
      await rolledBack(async (tx) => {
        const by = await userId(tx, USERS.admin.email);
        const p = await twoLeads(tx);
        await merge(tx, { kept: p.kept, merged: p.merged, by });
        const a = await familyContact(tx, FAMILY_A, 'أسرة الرقمين');
        await tx`insert into public.guardian_phones (phone_e164, guardian_id)
          values (${phone}, ${a.id})`;
        expect(await contactIdOf(tx, KEPT_PHONE)).toBe(a.contact);
        expect(await contactIdOf(tx, MERGED_PHONE)).toBe(a.contact);
        expect(await tagsOf(tx, a.contact)).toContain(p.tag);
      });
    });

  test("a student's own number follows them to another family", async () => {
    await rolledBack(async (tx) => {
      const a = await familyContact(tx, FAMILY_A, 'أسرة قديمة');
      const b = await familyContact(tx, FAMILY_B, 'أسرة جديدة');
      const [s] = await tx<{ id: string }[]>`insert into public.students
        (guardian_id, name, name_normalized, tz)
        values (${a.id}, 'طالب برقمه', 'طالب برقمه', 'Asia/Riyadh') returning id`;
      await tx`insert into public.guardian_phones (phone_e164, guardian_id, student_id)
        values (${STUDENT_PHONE}, ${a.id}, ${s?.id ?? null})`;
      expect(await contactIdOf(tx, STUDENT_PHONE)).toBe(a.contact);
      await tx`update public.students set guardian_id = ${b.id} where id = ${s?.id ?? null}`;
      expect(await contactIdOf(tx, STUDENT_PHONE)).toBe(b.contact);
    });
  });

  test('a renamed guardian with no messages renames the contact and tells it', async () => {
    await rolledBack(async (tx) => {
      const a = await familyContact(tx, FAMILY_A, 'اسم قديم');
      const told = { kind: 'contact.updated', payload: { contact_id: a.contact } };
      const before = (await eventsOf(tx, told)).length;
      await tx`update public.guardians set name = 'اسم جديد' where id = ${a.id}`;
      const [c] = await tx<{ name: string; search: string }[]>`select display_name as name,
        search_text as search from public.contacts where id = ${a.contact}`;
      expect(c?.name).toBe('اسم جديد');
      expect(c?.search).toBe(await fold(tx, 'اسم جديد'));
      expect(await eventsOf(tx, told)).toHaveLength(before + 1);
    });
  });
});

async function fold(tx: Tx, text: string): Promise<string | undefined> {
  const [f] = await tx<{ f: string }[]>`select public.search_fold(${text}) as f`;
  return f?.f;
}
