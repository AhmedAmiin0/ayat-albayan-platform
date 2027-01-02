import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PipelineRepo } from '@/modules/sales/pipeline/board';
import { aCardRow, LEAD } from './pipeline-card-row.builder';

const ASK = {
  ...{ viewer: 'v1', mode: 'all' as const, owner: null, stage: null },
  ...{ after: null, limit: 10, lead: null },
};

describe('PipelineRepo', () => {
  it('cards: the whole board without a cursor, a page from its cursor', async () => {
    const row = aCardRow().build();
    const t = fakeDb({ 'rpc:crm_pipeline_cards': [{ data: [row] }, { data: [] }] });
    const repo = new PipelineRepo(t.db);
    expect(await repo.cards(ASK)).toEqual([row]);
    await repo.cards({ ...ASK, stage: 'lost', after: { at: 'then', id: LEAD } });
    const asked = t.calls.flatMap((c) => c.args);
    expect(asked[0]).toMatchObject({ p_stage: null, p_after_at: null, p_after_id: null });
    expect(asked[1]).toMatchObject({ p_stage: 'lost', p_after_at: 'then', p_after_id: LEAD });
  });

  it('trials and names ask nothing for nobody', async () => {
    const t = fakeDb({});
    const repo = new PipelineRepo(t.db);
    expect(await repo.trials('v1', [])).toEqual([]);
    expect(await repo.names([])).toEqual([]);
    expect(t.trips).toEqual([]);
  });

  it('names: one person once, however many leads they own', async () => {
    const people = [{ id: 'a', full_name: 'سلمى' }];
    const t = fakeDb({ profiles: [{ data: people }] });
    expect(await new PipelineRepo(t.db).names(['a', 'a'])).toEqual(people);
    expect(t.argsOf('profiles', 'in')).toEqual(['id', ['a']]);
  });

  it('trials: of these leads, as this viewer may see them', async () => {
    const t = fakeDb({ 'rpc:crm_pipeline_trials': [{ data: [] }] });
    await new PipelineRepo(t.db).trials('v1', [LEAD]);
    const asked = { p_viewer: 'v1', p_leads: [LEAD] };
    expect(t.argsOf('rpc:crm_pipeline_trials', 'rpc')).toEqual([asked]);
  });

  it('move: the new stage, or nothing when the lead moved meanwhile', async () => {
    const t = fakeDb({ 'rpc:crm_lead_move': [{ data: 'lost' }, { data: null }] });
    const repo = new PipelineRepo(t.db);
    const input = { lead: LEAD, from: 'new' as const, to: 'lost' as const, actor: 'v1' };
    expect(await repo.move(input)).toBe('lost');
    expect(await repo.move(input)).toBeNull();
    const asked = { p_lead: LEAD, p_from: 'new', p_to: 'lost', p_actor: 'v1' };
    expect(t.argsOf('rpc:crm_lead_move', 'rpc')).toEqual([asked]);
  });

  it('staff: admins and sales who may still sign in; a failed read is an error', async () => {
    const t = fakeDb({ profiles: [{ data: [] }, { error: PG_ERRORS.other }] });
    const repo = new PipelineRepo(t.db);
    expect(await repo.staff()).toEqual([]);
    expect(t.argsOf('profiles', 'in')).toEqual(['role', ['admin', 'sales']]);
    expect(t.argsOf('profiles', 'is')).toEqual(['disabled_at', null]);
    expect(await answerOfRejection(repo.staff())).toMatchObject({ status: 500 });
  });
});
