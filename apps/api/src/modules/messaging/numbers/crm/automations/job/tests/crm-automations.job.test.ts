import { describe, expect, it, vi } from 'vitest';
import { CrmAutomationsJob } from '@/modules/messaging/numbers/crm/automations/job/crm-automations.job';
import { aClaimedRun, NOW } from './claimed-run.builder';

const { run, facts } = aClaimedRun()
  .steps([{ kind: 'end', key: 's1' }])
  .build();

function setup(opts: { on?: boolean[]; flipped?: boolean; followUps?: boolean } = {}) {
  const on = [...(opts.on ?? [true])];
  const repo = {
    claim: vi.fn(async () => [run]),
    facts: vi.fn(async () => new Map([[run.run_id, facts]])),
    advance: vi.fn(async () => true),
    offAll: vi.fn(async () => 1),
    sectionFlipped: vi.fn(async () => opts.flipped ?? false),
    tag: vi.fn(async () => true),
    halt: vi.fn(async () => true),
    turns: vi.fn(async () => []),
    assignStep: vi.fn(async () => true),
  };
  const reads = {
    sectionOn: vi.fn(async () => on.shift() ?? true),
    dayStart: vi.fn(async () => NOW),
    followUpsOn: vi.fn(async () => opts.followUps ?? false),
  };
  const writers = {
    busy: { stopBusy: vi.fn(async () => undefined) },
    bells: { stopped: vi.fn(async () => undefined) },
    queue: { queue: vi.fn() },
  };
  // The doubles stand in for the Nest providers; only their used methods exist.
  const job = Reflect.construct(CrmAutomationsJob, [repo, reads, writers]) as CrmAutomationsJob;
  return { job, repo, reads, writers };
}

describe('CrmAutomationsJob: one pass (docs/77-crm-automations-plan, Jobs)', () => {
  it('with the section off: every automation off and every run ended once, nothing claimed', async () => {
    const t = setup({ on: [false, false] });
    await t.job.runOnce(NOW);
    await t.job.runOnce(NOW);
    expect(t.repo.offAll).toHaveBeenCalledTimes(1);
    expect(t.repo.offAll).toHaveBeenCalledWith('section_off');
    expect(t.repo.claim).not.toHaveBeenCalled();
    expect(t.writers.queue.queue).not.toHaveBeenCalled();
  });

  it('an off that was on again before the next pass is still swept', async () => {
    const t = setup({ on: [true, true], flipped: true });
    await t.job.runOnce(NOW);
    expect(t.repo.offAll).not.toHaveBeenCalled();
    await t.job.runOnce(new Date(NOW.getTime() + 30_000));
    expect(t.repo.offAll).toHaveBeenCalledWith('section_off');
  });

  it('claims, reads the facts once and carries out each run’s step', async () => {
    const t = setup();
    expect(await t.job.runOnce(NOW)).toBe(1);
    expect(t.repo.claim).toHaveBeenCalledWith(20, NOW);
    expect(t.repo.facts).toHaveBeenCalledTimes(1);
    expect(t.repo.advance).toHaveBeenCalledWith(run.run_id, run.version, {
      step_key: 's1',
      outcome: 'ended',
      next_step: null,
    });
  });

  it('ends a run the follow-ups job would write to', async () => {
    const t = setup({ followUps: true });
    t.repo.facts.mockResolvedValueOnce(
      new Map([[run.run_id, { ...facts, lead_status: 'no_reply' }]]),
    );
    await t.job.runOnce(NOW);
    expect(t.repo.advance).toHaveBeenCalledWith(run.run_id, run.version, {
      step_key: null,
      next_step: null,
      end_reason: 'follow_ups_active',
    });
  });

  it('fails a run whose facts could not be read, and never throws', async () => {
    const t = setup();
    t.repo.facts.mockResolvedValueOnce(new Map());
    await t.job.runOnce(NOW);
    expect(t.repo.advance).toHaveBeenCalledWith(run.run_id, run.version, {
      step_key: null,
      next_step: null,
      failed: true,
    });
    t.repo.claim.mockRejectedValueOnce(new Error('down'));
    await expect(t.job.runOnce(NOW)).resolves.toBe(0);
  });

  it('counts the sends of this pass: two runs for one person never pass the cap of 3', async () => {
    const t = setup();
    const text = {
      kind: 'send' as const,
      key: 's1',
      message: { kind: 'text' as const, text: 'أهلًا' },
    };
    const other = { ...run, run_id: 'b7000000-0000-4000-8000-0000000000aa' };
    const full = { ...facts, steps: [text], today_sent: 2 };
    t.repo.claim.mockResolvedValueOnce([run, other]);
    t.repo.facts.mockResolvedValueOnce(
      new Map([
        [run.run_id, full],
        [other.run_id, { ...full, run_id: other.run_id }],
      ]),
    );
    t.writers.queue.queue.mockResolvedValue({ ok: true, messageId: other.run_id, already: false });
    await t.job.runOnce(new Date('2027-01-04T09:00:00.000Z'));
    expect(t.writers.queue.queue).toHaveBeenCalledTimes(1);
    expect(t.repo.advance).toHaveBeenLastCalledWith(
      other.run_id,
      other.version,
      expect.objectContaining({ step_key: null }),
    );
  });
});
