import { expect, test } from '@playwright/test';
import { as, rolledBack, type Tx, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { contactIdOf, guardian, lead } from '../../support/messaging/crm-contacts/rows';

// docs/77 §8 (migration 20261231000500): the answers tables are the service role's alone, the
// search reads the stored Arabic fold, the chat kind gates every draft, and the purge keeps the
// counts. Invented numbers in the +9665000079xx range.

const NEW = '+966500007981';
const FAMILY = '+966500007982';
const APPLICANT = '+966500007983';

async function chatOf(tx: Tx, phone: string): Promise<string> {
  const contact = await contactIdOf(tx, phone);
  const [c] = await tx<{ id: string }[]>`insert into public.conversations
      (channel, external_id, contact_id) values ('whatsapp', ${phone}, ${contact})
    on conflict (channel, external_id) do update set contact_id = excluded.contact_id
    returning id`;
  if (!c) throw new Error('conversation not written');
  return c.id;
}

async function text(tx: Tx, t: { title: string; body: string; active?: boolean }) {
  const [k] = await tx<{ id: string }[]>`insert into public.crm_ai_knowledge (title, body, active)
    values (${t.title}, ${t.body}, ${t.active ?? true}) returning id`;
  if (!k) throw new Error('text not written');
  return k.id;
}

const find = (tx: Tx, q: string, limit = 3) =>
  tx<{ id: string }[]>`select id from public.crm_ai_knowledge_find(${q}, ${limit})`;

test.describe('crm answers SQL (20261231000500)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('nobody signed in reads or writes the answers tables, the admin neither', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await text(tx, { title: 'المواعيد', body: 'نعمل من الأحد إلى الخميس.' });
      const read = () => tx`select id from public.crm_ai_knowledge`;
      await expect(tx.savepoint(() => as(tx, admin, read))).rejects.toThrow(/permission denied/);
      const write = () => tx`insert into public.crm_ai_answers (mode, request_id, state)
        values ('try', gen_random_uuid(), 'shown')`;
      await expect(tx.savepoint(() => as(tx, admin, write))).rejects.toThrow(/permission denied/);
      const call = () => tx`select public.crm_answers_chat_kind(gen_random_uuid())`;
      await expect(tx.savepoint(() => as(tx, admin, call))).rejects.toThrow(/permission denied/);
    });
  });

  test('the search matches Arabic spelling variants, active texts only, at most five', async () => {
    await rolledBack(async (tx) => {
      const trial = await text(tx, {
        title: 'الحلقة التجريبية',
        body: 'الحلقة التجريبية مجانية لكل طالب.',
      });
      await text(tx, {
        title: 'الحلقة القديمة',
        body: 'الحلقة التجريبية كانت مدفوعة.',
        active: false,
      });
      expect((await find(tx, 'هل الحلقه التجريبيه مجانيه؟')).map((r) => r.id)).toEqual([trial]);
      expect(await find(tx, 'xyz qqq')).toEqual([]);
      await tx`insert into public.crm_ai_knowledge (title, body)
        select 'نص ' || n, 'الحلقة التجريبية' from generate_series(1, 7) n`;
      expect((await find(tx, 'الحلقة التجريبية', 50)).length).toBe(5);
    });
  });

  test('the chat kind: a lead is a new client, a family and an applicant are not', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: NEW });
      await guardian(tx, { phone: FAMILY, name: 'ولي أمر تجريبي' });
      await lead(tx, { phone: APPLICANT });
      await tx`insert into public.job_applicants (phone_e164, name) values (${APPLICANT}, 'متقدم')`;
      const kind = async (phone: string) => {
        const id = await chatOf(tx, phone);
        const [r] = await tx<{ k: string }[]>`select public.crm_answers_chat_kind(${id}) as k`;
        return r?.k;
      };
      expect(await kind(NEW)).toBe('new_client');
      expect(await kind(FAMILY)).toBe('family');
      expect(await kind(APPLICANT)).toBe('applicant');
      const [none] = await tx<{ k: string }[]>`select
        public.crm_answers_chat_kind(gen_random_uuid()) as k`;
      expect(none?.k).toBe('unknown');
    });
  });

  test('the purge empties texts older than 90 days and keeps the counts', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.crm_ai_answers
          (mode, request_id, state, text, tokens_in, tokens_out, created_at)
        values ('draft', gen_random_uuid(), 'sent', 'قديم', 100, 20, now() - interval '91 days'),
          ('draft', gen_random_uuid(), 'shown', 'حديث', 50, 10, now() - interval '1 day')`;
      const [p] = await tx<{ n: number }[]>`select public.crm_ai_answers_purge() as n`;
      expect(p?.n).toBe(1);
      const kept = await tx<{ text: string | null; tokens_in: number }[]>`select text, tokens_in
        from public.crm_ai_answers order by created_at`;
      expect(kept).toEqual([
        { text: null, tokens_in: 100 },
        { text: 'حديث', tokens_in: 50 },
      ]);
      const [u] = await tx<{ drafts: number; sent: number }[]>`select drafts, sent
        from public.crm_ai_answers_use(now() - interval '100 days', now())`;
      expect(u).toEqual({ drafts: 2, sent: 1 });
    });
  });
});
