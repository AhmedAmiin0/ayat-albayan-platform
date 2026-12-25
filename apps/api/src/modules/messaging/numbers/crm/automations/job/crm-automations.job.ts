import { Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { PassReads } from '@/modules/messaging/numbers/crm/automations/access';
import {
  AutomationJobRepo,
  type ClaimedRun,
  type RunFacts,
} from '@/modules/messaging/numbers/crm/automations/store';
import { nextAction } from './next-action';
import type { PassContext } from './next-action.types';
import { PassWriters } from './pass-writers';
import { RunStep } from './run-step';

const EVERY_MS = 30_000;
const FIRST_RUN_MS = 45_000;
const BATCH = 20;

/**
 * The pass (docs/77-crm-automations-plan, Jobs): with the section off, every automation
 * off and every open run ended, once; else the busy stop, then up to 20 due runs claimed, their
 * facts read once and each run's nextAction carried out. Safe on two instances: the claim skips
 * locked runs and every write compares the claim's version.
 */
@BackgroundJob({ name: 'crm-automations', kick: 'kick' })
@Injectable()
export class CrmAutomationsJob extends TickerJob {
  private readonly log = new Logger(CrmAutomationsJob.name);
  // poll: a wait ends at a time, and the job must notice a section switched off while it slept.
  protected readonly ticker = new Ticker({
    name: CrmAutomationsJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
    timer: 'kick',
  });
  private readonly steps: RunStep;
  private lastPass: Date | null = null;
  private sweptOff = false;
  /** Sends queued in this pass per contact: the facts were read once, before them (rule 8). */
  private passSends = new Map<string, number>();

  constructor(
    private readonly repo: AutomationJobRepo,
    private readonly reads: PassReads,
    private readonly writers: PassWriters,
  ) {
    super();
    this.steps = new RunStep({ repo, queue: writers.queue, bells: writers.bells });
  }

  kick(): Promise<void> {
    return this.ticker.kick();
  }

  /** One pass. Never throws; one run's failure leaves its lease to run out and be claimed again. */
  async runOnce(now = new Date()): Promise<number> {
    try {
      if (!(await this.gateOpen(now))) return 0;
      await this.writers.busy.stopBusy(now);
      return await this.claimAndRun(now);
    } catch (e) {
      this.log.error(`crm automations pass aborted: ${String(e)}`);
      return 0;
    }
  }

  /** Off: the sweep once (rule 17). On after an off this pass did not see: the sweep too. */
  private async gateOpen(now: Date): Promise<boolean> {
    const since = this.lastPass;
    this.lastPass = now;
    const on = await this.reads.sectionOn();
    const sweep = on ? await this.missedOff(since) : !this.sweptOff;
    if (sweep) await this.repo.offAll('section_off');
    this.sweptOff = !on;
    return on;
  }

  private async missedOff(since: Date | null): Promise<boolean> {
    return since !== null && (await this.repo.sectionFlipped(since));
  }

  private async claimAndRun(now: Date): Promise<number> {
    const runs = await this.repo.claim(BATCH, now);
    if (runs.length === 0) return 0;
    const facts = await this.repo.facts(
      runs.map((r) => r.run_id),
      await this.reads.dayStart(now),
    );
    this.passSends = new Map();
    const ctx: PassContext = { now, sectionOn: true, followUpsOn: await this.reads.followUpsOn() };
    for (const run of runs) await this.one(run, facts.get(run.run_id), ctx);
    return runs.length;
  }

  private async one(run: ClaimedRun, facts: RunFacts | undefined, ctx: PassContext): Promise<void> {
    try {
      if (facts === undefined) {
        await this.repo.advance(run.run_id, run.version, {
          step_key: null,
          next_step: null,
          failed: true,
        });
        return;
      }
      const sent = this.passSends.get(run.contact_id) ?? 0;
      const seen = { ...facts, today_sent: facts.today_sent + sent };
      const action = nextAction({ run, facts: seen, ctx });
      if (action.kind === 'send') this.passSends.set(run.contact_id, sent + 1);
      await this.steps.run({ run, facts, action });
    } catch (e) {
      this.log.warn(`automation run ${run.run_id} failed this pass: ${String(e)}`);
    }
  }
}
