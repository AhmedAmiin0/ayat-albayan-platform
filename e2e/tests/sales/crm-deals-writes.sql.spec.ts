import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { contactIdOf, eventsOf, lead } from '../../support/messaging/crm-contacts/rows';
import {
  createDeal,
  dealAudits,
  dealCards,
  moveDeal,
  pipelineOf,
} from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migration 20261230000150): a deal moves
// freely within its pipeline by compare-and-set, with one audit row and one deal.stage_changed;
// already there is no write; a stale `from` answers the current stage; another pipeline's stage
// is refused; a failing broadcast keeps the outbox row; a deal never touches the lead.
// Rolled back; database only.

const A = '+966500006511';

async function world(tx: Tx) {
  const admin = await userId(tx, USERS.admin.email);
  const leadId = await lead(tx, { phone: A, name: 'عميل النقل' });
  const contact = await contactIdOf(tx, A);
  const p = await pipelineOf(tx, ['أولى', 'ثانية', 'ثالثة']);
  const [one = '', two = '', three = ''] = p.stages;
  const made = await createDeal(tx, { viewer: admin, pipeline: p.id, stage: one, contact });
  return { admin, leadId, contact, pipeline: p.id, one, two, three, deal: made.deal_id ?? '' };
}

const stageEvents = (tx: Tx, deal: string) =>
  eventsOf(tx, { kind: 'deal.stage_changed', payload: { deal_id: deal } });

test.describe('crm deal writes (20261230000150)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('create writes the deal, one audit row and one event from null', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      expect(await dealAudits(tx, w.deal)).toEqual(['create']);
      const [e] = await tx<{ payload: Record<string, string | null> }[]>`select payload
        from public.domain_events where kind = 'deal.stage_changed'
          and payload ->> 'deal_id' = ${w.deal}`;
      expect(e?.payload).toEqual({ deal_id: w.deal, from: null, to: w.one });
    });
  });

  test('a move writes once; the same stage writes nothing; a stale from is told', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const by = { viewer: w.admin, deal: w.deal };
      expect(await moveDeal(tx, { ...by, from: w.one, to: w.two })).toMatchObject({
        outcome: 'moved',
        stage_id: w.two,
      });
      expect(await moveDeal(tx, { ...by, from: w.one, to: w.two })).toMatchObject({
        outcome: 'same',
      });
      expect(await moveDeal(tx, { ...by, from: w.one, to: w.three })).toMatchObject({
        outcome: 'stage_changed',
        stage_id: w.two,
      });
      expect((await dealAudits(tx, w.deal)).sort()).toEqual(['create', 'stage_change']);
      expect(await stageEvents(tx, w.deal)).toHaveLength(2);
    });
  });

  test("another pipeline's stage is refused and the lead never changes", async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const other = await pipelineOf(tx, ['أخرى']);
      const to = other.stages[0] ?? '';
      const r = await moveDeal(tx, { viewer: w.admin, deal: w.deal, from: w.one, to });
      expect(r).toMatchObject({ outcome: 'stage_missing', stage_id: w.one });
      const [l] = await tx<{ status: string }[]>`select status::text from public.leads
        where id = ${w.leadId}`;
      expect(l?.status).toBe('new');
    });
  });

  test('a deal in an archived pipeline is not moved', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      await tx`update public.pipelines set archived_at = now() where id = ${w.pipeline}`;
      const r = await moveDeal(tx, { viewer: w.admin, deal: w.deal, from: w.one, to: w.two });
      expect(r).toMatchObject({ outcome: 'stage_missing', stage_id: w.one });
    });
  });

  test('a contact that is gone or emptied is 404, an unknown deal too', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      await tx`update public.contacts set emptied_at = now() where id = ${w.contact}`;
      const made = await createDeal(tx, { ...w, viewer: w.admin, stage: w.one });
      expect(made.outcome).toBe('contact_missing');
      const gone = '00000000-0000-4000-8000-000000000000';
      const r = await moveDeal(tx, { viewer: w.admin, deal: gone, from: w.one, to: w.two });
      expect(r.outcome).toBe('not_found');
    });
  });

  test('a failing broadcast keeps the move and its outbox row', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      await tx`create or replace function public.crm_pipeline_send(p_kind text, p_payload jsonb)
        returns void language plpgsql as $$ begin raise exception 'e2e: no realtime'; end $$`;
      const r = await moveDeal(tx, { viewer: w.admin, deal: w.deal, from: w.one, to: w.two });
      expect(r.outcome).toBe('moved');
      expect(await stageEvents(tx, w.deal)).toHaveLength(2);
    });
  });

  test('counts equal rows for every owner filter', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const sales = await staffUser(tx, { tag: 'deals-count', role: 'sales' });
      const pairs = ['all', 'mine', 'none'].flatMap((mode) =>
        [w.admin, sales].map((viewer) => ({ viewer, mode })),
      );
      for (const { viewer, mode } of pairs) {
        const cards = await dealCards(tx, { viewer, pipeline: w.pipeline, mode });
        const counts = cards.map((c) => [
          c.stage_count,
          cards.filter((x) => x.stage_id === c.stage_id).length,
        ]);
        for (const [count, rows] of counts) expect(count).toBe(rows);
      }
    });
  });
});
