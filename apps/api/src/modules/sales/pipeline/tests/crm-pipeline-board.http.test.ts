import type { LeadStatus } from '@ab/catalog';
import { pipelineCardSchema, type PipelineCard } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aCardRow, LEAD } from './pipeline-card-row.builder';

// docs/77-crm-pipeline-plan «What an action opens», Review focus 3: no card with a family opens a
// new-student wizard, for the admin or sales; a family's package refuses four stages.

const MISSED = {
  lead_id: LEAD,
  lesson_id: 'f1000000-0000-4000-8000-000000000002',
  status: 'no_show' as const,
  attendance: null,
  starts_at: '2026-12-01T10:00:00.000Z',
  ends_at: '2026-12-01T10:45:00.000Z',
};

describe('the cards of GET /crm/pipeline', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    fresh(t, { pipeline: true, inbox: true });
    t.keys.set(USERS.admin.id, ['pipeline.read', 'pipeline.move', 'inbox.read', 'booking.write']);
  });

  const card = async (token: 'admin' | 'sales'): Promise<PipelineCard> => {
    const res = await t.call({ method: 'GET', url: '/crm/pipeline?owner=all', token });
    const stage = res.json().stages.find((s: { count: number }) => s.count > 0);
    return stage.cards[0];
  };
  const keysOf = (o: object) => Object.keys(o).sort();
  const moveTo = (c: PipelineCard, stage: LeadStatus) => c.moves.find((m) => m.stage === stage);

  it('a card on the wire holds exactly the keys of the contract: no money, no child', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').ofFamily('family').build()]);
    expect(keysOf(await card('admin'))).toEqual(keysOf(pipelineCardSchema.shape));
  });

  it('a stored number the phone rules refuse is sent as no number, never a broken board', async () => {
    const bad = aCardRow().inStage('contacted').withPhone('+9665000069001').build();
    t.repo.cards.mockResolvedValue([bad]);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline?owner=all', token: 'admin' });
    expect(res.statusCode).toBe(200);
    expect((await card('admin')).phone).toBeNull();
  });

  it.each(['admin', 'sales'] as const)(
    '%s: a trial_done lead with a family subscribes in the chat',
    async (token) => {
      t.repo.cards.mockResolvedValue([aCardRow().inStage('trial_done').ofFamily('family').build()]);
      expect(moveTo(await card(token), 'converted')).toMatchObject({
        kind: 'action',
        opens: 'chat',
      });
    },
  );

  it.each(['admin', 'sales'] as const)(
    '%s: a contacted lead after a missed trial books in the chat',
    async (token) => {
      t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').ofFamily('family').build()]);
      t.repo.trials.mockResolvedValue([MISSED]);
      expect(moveTo(await card(token), 'trial_booked')).toMatchObject({
        kind: 'action',
        opens: 'chat',
      });
    },
  );

  it('no family: the admin opens the wizard, sales the register dialog or the chat', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').build()]);
    const admin = await card('admin');
    expect([moveTo(admin, 'trial_booked')?.opens, moveTo(admin, 'converted')?.opens]).toEqual([
      'wizard',
      'wizard',
    ]);
    const sales = await card('sales');
    expect([moveTo(sales, 'trial_booked')?.opens, moveTo(sales, 'converted')?.opens]).toEqual([
      'register',
      'chat',
    ]);
  });

  it('a second lead of a subscribed family is refused four stages', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').subscribed().build()]);
    const c = await card('admin');
    for (const stage of ['interested_no_slot', 'no_reply', 'trial_booked', 'converted'] as const)
      expect(moveTo(c, stage)).toMatchObject({ kind: 'refused', reason: 'already_subscribed' });
  });

  it('a teacher number books and subscribes nothing', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').ofFamily('teacher').build()]);
    const c = await card('admin');
    expect(moveTo(c, 'converted')).toMatchObject({ kind: 'refused', reason: 'teacher_number' });
  });

  it('the wizard needs booking.write, every action inbox.read', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().inStage('contacted').build()]);
    t.keys.set(USERS.admin.id, ['pipeline.read', 'pipeline.move', 'inbox.read']);
    expect(moveTo(await card('admin'), 'converted')).toMatchObject({
      kind: 'refused',
      reason: 'no_right',
    });
    t.keys.set(USERS.admin.id, ['pipeline.read', 'pipeline.move']);
    expect(moveTo(await card('admin'), 'converted')).toMatchObject({
      kind: 'refused',
      reason: 'no_number',
    });
  });

  it('counts each stage from the read and keeps the follow-up of a follow-up stage', async () => {
    t.timing.read.mockResolvedValue({ hours: [24], slots_from_hours: 24, slots_to_days: 3 });
    t.repo.cards.mockResolvedValue([aCardRow().inStage('no_reply').counted(14).build()]);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline' });
    const stage = res.json().stages.find((s: { stage: string }) => s.stage === 'no_reply');
    expect(stage.count).toBe(14);
    expect(stage.cards[0].follow_up).toEqual({ at: '2026-12-31T07:00:00.000Z', paused: false });
    expect(res.json().stages.map((s: { stage: string }) => s.stage)).toHaveLength(8);
  });
});
