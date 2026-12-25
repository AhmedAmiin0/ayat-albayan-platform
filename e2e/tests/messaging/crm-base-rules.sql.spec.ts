import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { contactIdOf, guardian, lead } from '../../support/messaging/crm-contacts/rows';

// Migration 20261231000600: the stop list asked in SQL is false for any stopped address and for
// no address at all. Migration 20261231000700: a job's address for a contact is never a
// student's own number. Rolled back; database only, nothing is sent.

const MAIN = '+966500071901';
const SECOND = '+966500071902';
const CHILD = '+966500071903';
const LEAD = '+966500071904';

const allowed = async (tx: Tx, ids: string[] | null): Promise<boolean | undefined> => {
  const [r] = await tx<{ ok: boolean }[]>`select public.crm_marketing_allowed('whatsapp',
    ${ids}::text[]) as ok`;
  return r?.ok;
};

const addressOf = async (tx: Tx, contact: string): Promise<string | null | undefined> => {
  const [r] = await tx<{ external_id: string | null }[]>`select external_id
    from public.crm_contact_address(array[${contact}]::uuid[])`;
  return r?.external_id;
};

const child = async (tx: Tx, family: string): Promise<void> => {
  const [s] = await tx<{ id: string }[]>`insert into public.students
    (guardian_id, name, name_normalized, tz)
    values (${family}, 'طالب برقمه', 'طالب برقمه', 'Asia/Riyadh') returning id`;
  await tx`insert into public.guardian_phones (phone_e164, guardian_id, student_id)
    values (${CHILD}, ${family}, ${s?.id ?? null})`;
};

test.describe('crm base rules (20261231000600, 700)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('any open stop, an empty list or a null list is false', async () => {
    await rolledBack(async (tx) => {
      expect(await allowed(tx, [MAIN, SECOND])).toBe(true);
      expect(await allowed(tx, [])).toBe(false);
      expect(await allowed(tx, null)).toBe(false);
      await tx`select public.message_opt_outs_stop('whatsapp', array[${SECOND}], 'staff')`;
      expect(await allowed(tx, [MAIN, SECOND])).toBe(false);
      expect(await allowed(tx, [MAIN])).toBe(true);
      await tx`select public.message_opt_outs_allow('whatsapp', array[${SECOND}], 'staff')`;
      expect(await allowed(tx, [MAIN, SECOND])).toBe(true);
    });
  });

  test("a family whose only identity left is the child's number: the guardian's", async () => {
    await rolledBack(async (tx) => {
      const g = await guardian(tx, { phone: MAIN, name: 'أسرة الطالب' });
      await child(tx, g);
      const contact = await contactIdOf(tx, CHILD);
      await tx`delete from public.contact_identities
        where contact_id = ${contact} and external_id <> ${CHILD}`;
      expect(await addressOf(tx, contact)).toBe(MAIN);
    });
  });

  test('two family numbers: the primary one, never the second or the child', async () => {
    await rolledBack(async (tx) => {
      const g = await guardian(tx, { phone: MAIN, name: 'أسرة الرقمين' });
      await child(tx, g);
      await tx`insert into public.guardian_phones (phone_e164, guardian_id)
        values (${SECOND}, ${g})`;
      expect(await addressOf(tx, await contactIdOf(tx, SECOND))).toBe(MAIN);
    });
  });

  test("a lead: its own number; a lead on a family's number: the guardian's", async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: LEAD });
      expect(await addressOf(tx, await contactIdOf(tx, LEAD))).toBe(LEAD);
      const g = await guardian(tx, { phone: MAIN, name: 'أسرة وعميل' });
      await tx`insert into public.guardian_phones (phone_e164, guardian_id)
        values (${SECOND}, ${g})`;
      await lead(tx, { phone: SECOND });
      expect(await addressOf(tx, await contactIdOf(tx, SECOND))).toBe(MAIN);
    });
  });

  test("a contact whose only number is a student's own has no address", async () => {
    await rolledBack(async (tx) => {
      const g = await guardian(tx, { phone: MAIN, name: 'أسرة بلا رقم' });
      await child(tx, g);
      const contact = await contactIdOf(tx, CHILD);
      await tx`update public.contacts set guardian_id = null where id = ${contact}`;
      await tx`delete from public.contact_identities
        where contact_id = ${contact} and external_id <> ${CHILD}`;
      expect(await addressOf(tx, contact)).toBeNull();
    });
  });
});
