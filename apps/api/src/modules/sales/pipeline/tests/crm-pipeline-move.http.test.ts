import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aCardRow, LEAD } from './pipeline-card-row.builder';

// docs/77-crm-pipeline-plan «Races», Review focus 1 and 4: the server judges every move again on
// fresh facts; raw requests cannot write converted or trial_booked without a trial ahead.

const url = `/crm/pipeline/leads/${LEAD}/move`;
const AHEAD = new Date(Date.now() + 86_400_000).toISOString();
const trialAhead = {
  lead_id: LEAD,
  lesson_id: 'f1000000-0000-4000-8000-000000000001',
  status: 'scheduled' as const,
  attendance: null,
  starts_at: AHEAD,
  ends_at: new Date(Date.parse(AHEAD) + 2_700_000).toISOString(),
};

describe('POST /crm/pipeline/leads/:id/move', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, inbox: true });
  });

  const move = (body: object, token: 'admin' | 'sales' = 'admin') =>
    t.call({ method: 'POST', url, token, body });

  it('writes a free move through the one RPC', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().build()]);
    t.repo.move.mockResolvedValue('contacted');
    const res = await move({ from: 'new', to: 'contacted' });
    expect([res.statusCode, res.json()]).toEqual([200, { stage: 'contacted', moved: true }]);
    expect(t.repo.move).toHaveBeenCalledWith({
      lead: LEAD,
      from: 'new',
      to: 'contacted',
      actor: USERS.admin.id,
    });
  });

  it('answers 200 without a write when the lead is already there', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').build()]);
    const res = await move({ from: 'new', to: 'contacted' });
    expect([res.statusCode, res.json()]).toEqual([200, { stage: 'contacted', moved: false }]);
    expect(t.repo.move).not.toHaveBeenCalled();
  });

  it('answers 409 stage_changed with the current stage, before and after the write', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('no_reply').build()]);
    const before = await move({ from: 'new', to: 'contacted' });
    expect([before.statusCode, before.json()]).toMatchObject([
      409,
      { code: 'stage_changed', stage: 'no_reply' },
    ]);
    t.repo.cards
      .mockResolvedValueOnce([aCardRow().build()])
      .mockResolvedValueOnce([aCardRow().inStage('lost').build()]);
    t.repo.move.mockResolvedValue(null);
    const after = await move({ from: 'new', to: 'contacted' });
    expect(after.json()).toMatchObject({ code: 'stage_changed', stage: 'lost' });
  });

  it('answers 200 to the second of two identical moves: the lead is already there', async () => {
    t.repo.cards
      .mockResolvedValueOnce([aCardRow().build()])
      .mockResolvedValueOnce([aCardRow().inStage('contacted').build()]);
    t.repo.move.mockResolvedValue(null);
    const res = await move({ from: 'new', to: 'contacted' });
    expect([res.statusCode, res.json()]).toEqual([200, { stage: 'contacted', moved: false }]);
  });

  it('answers 404 for a lead that is gone (or hidden)', async () => {
    t.repo.cards.mockResolvedValue([]);
    const res = await move({ from: 'new', to: 'contacted' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'lead_not_found']);
  });

  it('never writes converted or trial_booked from a raw request', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('trial_done').build()]);
    for (const to of ['converted', 'trial_booked']) {
      const res = await move({ from: 'trial_done', to, confirmed: true });
      expect([res.statusCode, res.json().code]).toEqual([409, 'move_refused']);
    }
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').build()]);
    const booked = await move({ from: 'contacted', to: 'trial_booked', confirmed: true });
    expect(booked.json()).toMatchObject({ code: 'move_refused', reason: 'book_trial' });
    expect(t.repo.move).not.toHaveBeenCalled();
  });

  it('lets trial_booked through only with a real trial ahead', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').ofFamily('family').build()]);
    t.repo.trials.mockResolvedValue([trialAhead]);
    t.repo.move.mockResolvedValue('trial_booked');
    expect((await move({ from: 'contacted', to: 'trial_booked' })).statusCode).toBe(200);
  });

  it('asks for a confirmation it did not get, then writes once confirmed', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').build()]);
    t.timing.read.mockResolvedValue({ hours: [24], slots_from_hours: 24, slots_to_days: 3 });
    const asked = await move({ from: 'contacted', to: 'no_reply' });
    expect([asked.statusCode, asked.json().code, asked.json().reason]).toEqual([
      409,
      'needs_confirm',
      'follow_up',
    ]);
    t.repo.move.mockResolvedValue('no_reply');
    expect((await move({ from: 'contacted', to: 'no_reply', confirmed: true })).statusCode).toBe(
      200,
    );
  });

  it('a trial ahead refuses lost, naming the trial time', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('trial_booked').ofFamily('family').build()]);
    t.repo.trials.mockResolvedValue([trialAhead]);
    const res = await move({ from: 'trial_booked', to: 'lost', confirmed: true });
    expect(res.json()).toMatchObject({ code: 'move_refused', reason: 'trial_ahead', at: AHEAD });
  });
});
