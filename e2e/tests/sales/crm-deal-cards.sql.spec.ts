import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { contactIdOf, lead } from '../../support/messaging/crm-contacts/rows';
import { code } from '../../support/sales/assistant';
import { adminWith, dealCards, pipelineOf, rawDeal } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migration 20261230000140): a stage page
// answers that stage only; half a page mark is refused (22023), never an empty page; a title
// that is a number is hidden from a viewer without inbox.read, on the board and in the contact
// panel, as a name is. Rolled back; database only.

const A = '+966500006551';
const TITLE = 'اتصل ٠٥٠٠٠٠٦٥٥١';

async function world(tx: Tx) {
  const admin = await userId(tx, USERS.admin.email);
  await lead(tx, { phone: A, name: 'عميل البطاقات' });
  await tx`select public.crm_contact_chat_ensure(${A}, null)`;
  const contact = await contactIdOf(tx, A);
  const p = await pipelineOf(tx, ['أولى', 'ثانية']);
  const [one = '', two = ''] = p.stages;
  const deal = await rawDeal(tx, { pipeline: p.id, stage: one, contact });
  await rawDeal(tx, { pipeline: p.id, stage: two, contact });
  await tx`update public.deals set title = ${TITLE} where id = ${deal}`;
  return { admin, contact, pipeline: p.id, one, two, deal };
}

interface Mark {
  at: Date | null;
  after: string | null;
}

const page = (tx: Tx, w: { admin: string; pipeline: string; one: string }, m: Mark) =>
  tx`select deal_id from public.crm_deal_cards(${w.admin}::uuid, ${w.pipeline}::uuid, 'all', null,
    ${w.one}::uuid, ${m.at}::timestamptz, ${m.after}::uuid, 10, null)`;

async function titlesOf(tx: Tx, input: { viewer: string; contact: string }) {
  const [c] = await tx<{ id: string }[]>`select id from public.conversations
    where contact_id = ${input.contact} limit 1`;
  const rows = await tx<{ title: string | null }[]>`select title from
    public.crm_deals_of_conversation(${input.viewer}::uuid, ${c?.id ?? null}::uuid)`;
  return rows.map((r) => r.title);
}

test.describe('crm deal cards (20261230000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a stage page answers that stage only', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const cards = await dealCards(tx, { viewer: w.admin, pipeline: w.pipeline, stage: w.one });
      expect(cards.map((c) => [c.deal_id, c.stage_id, c.stage_count])).toEqual([
        [w.deal, w.one, 1],
      ]);
    });
  });

  test('half a page mark is refused, a whole one pages on', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      expect(await code(tx, () => page(tx, w, { at: new Date(), after: null }))).toBe('22023');
      expect(await code(tx, () => page(tx, w, { at: null, after: w.deal }))).toBe('22023');
      expect(await page(tx, w, { at: new Date('2000-01-01'), after: w.deal })).toEqual([]);
    });
  });

  test('a title that is a number is hidden without inbox.read', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const bare = await staffUser(tx, { tag: 'deal-title-bare', role: 'admin' });
      await adminWith(tx, { profile: bare, keys: ['pipeline.read', 'contacts.read'] });
      const titles = async (viewer: string) => {
        const rows = await tx<{ deal_id: string; title: string | null }[]>`select deal_id, title
          from public.crm_deal_cards(${viewer}::uuid, ${w.pipeline}::uuid, 'all', null,
            ${w.one}::uuid, null, null, 10, null)`;
        return rows.map((r) => r.title);
      };
      expect(await titles(w.admin)).toEqual([TITLE]);
      expect(await titles(bare)).toEqual([null]);
      expect(await titlesOf(tx, { viewer: w.admin, contact: w.contact })).toContain(TITLE);
      expect(await titlesOf(tx, { viewer: bare, contact: w.contact })).not.toContain(TITLE);
    });
  });
});
