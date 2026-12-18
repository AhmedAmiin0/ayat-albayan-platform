import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import {
  BACKFILL,
  NO_GAPS,
  contactOf,
  conversationsOf,
  familyWithTwoNumbers,
  parity,
} from '../../support/messaging/crm';

// docs/77 §4 (migrations 20261222000100-130): every WhatsApp message keeps a conversation, a
// contact and an identity through the thread_summaries trigger path; a person is one contact.
// Rolled back; database only, nothing is sent.

const NEW = '+966500007701';
const MAIN = '+966500007702';
const SECOND = '+966500007703';
const BOTH = '+966500007704';
const TEACHER = '+966500007705';

test.describe('crm conversations kept by the thread trigger (20261222000110)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a new inbound and a new outbound message each get a conversation and an identity', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.messages (direction, phone_e164, body, line)
        values ('inbound', ${NEW}, 'one', 'chat')`;
      await tx`insert into public.messages (direction, phone_e164, body, line, status)
        values ('outbound', ${NEW}, 'two', 'chat', 'sent')`;
      expect(await conversationsOf(tx, NEW)).toEqual({ conversations: 1, filled: true });
      expect((await contactOf(tx, NEW))?.phones).toEqual([NEW]);
    });
  });

  test('the same phone on the chat and the notifications line is one conversation', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.messages (direction, phone_e164, body, line) values
        ('inbound', ${NEW}, 'chat', 'chat'), ('inbound', ${NEW}, 'note', 'notifications')`;
      expect(await conversationsOf(tx, NEW)).toEqual({ conversations: 1, filled: true });
    });
  });

  test("a guardian's second number joins the guardian's contact", async () => {
    await rolledBack(async (tx) => {
      await familyWithTwoNumbers(tx, { name: 'أم سارة', main: MAIN, second: SECOND });
      await tx`insert into public.messages (direction, phone_e164, body) values
        ('inbound', ${MAIN}, 'main'), ('inbound', ${SECOND}, 'second')`;
      const contact = await contactOf(tx, SECOND);
      expect(contact).toMatchObject({ display_name: 'أم سارة', guardian: true });
      expect(contact?.phones).toEqual([MAIN, SECOND]);
      expect(await parity(tx)).toEqual(NO_GAPS);
    });
  });

  test('a lead who became a guardian is one contact with both links, named as the guardian', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.leads (phone_e164, name) values (${BOTH}, 'عميل جديد')`;
      await tx`insert into public.messages (direction, phone_e164, body) values ('inbound', ${BOTH}, 'hi')`;
      expect(await contactOf(tx, BOTH)).toMatchObject({ lead: true, guardian: false });
      await tx`insert into public.guardians (name, phone_e164, tz)
        values ('أبو خالد', ${BOTH}, 'Asia/Riyadh')`;
      await tx`insert into public.messages (direction, phone_e164, body) values ('inbound', ${BOTH}, 'again')`;
      expect(await contactOf(tx, BOTH)).toMatchObject({
        display_name: 'أبو خالد',
        guardian: true,
        lead: true,
        phones: [BOTH],
      });
      expect(await conversationsOf(tx, BOTH)).toEqual({ conversations: 1, filled: true });
    });
  });

  test("a teacher's phone links the teacher", async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.teachers (display_name_ar, gender, phone_e164)
        values ('معلم التجربة', 'female', ${TEACHER})`;
      await tx`insert into public.messages (direction, phone_e164, body) values ('inbound', ${TEACHER}, 'x')`;
      expect(await contactOf(tx, TEACHER)).toMatchObject({ teacher: true, guardian: false });
    });
  });

  test('the backfill leaves no gap, and running it again changes nothing', async () => {
    await rolledBack(async (tx) => {
      await tx`update public.messages set conversation_id = null`;
      await tx`delete from public.conversations`;
      await tx.unsafe(BACKFILL);
      expect(await parity(tx)).toEqual(NO_GAPS);
      const [before] = await tx<
        { n: number }[]
      >`select count(*)::int as n from public.conversations`;
      await tx.unsafe(BACKFILL);
      const [after] = await tx<
        { n: number }[]
      >`select count(*)::int as n from public.conversations`;
      expect(after?.n).toBe(before?.n);
    });
  });
});
