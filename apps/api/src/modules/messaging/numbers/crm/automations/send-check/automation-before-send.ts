import { restEndsAt } from '@ab/time';
import { forwardRef, Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { PassReads } from '@/modules/messaging/numbers/crm/automations/access';
import { endCheck } from '@/modules/messaging/numbers/crm/automations/job';
import {
  AutomationJobRepo,
  type ClaimedRun,
  type RunFacts,
} from '@/modules/messaging/numbers/crm/automations/store';
import {
  BeforeSendRegistry,
  type BeforeSendOwner,
  type BeforeSendRow,
  type BeforeSendVerdict,
} from '@/modules/messaging/whatsapp';

const GONE = ['ended', 'failed'];
const OVER: BeforeSendVerdict = { kind: 'drop', reason: 'run_over' };

interface Seen {
  run: ClaimedRun;
  facts: RunFacts;
}

/**
 * Asked right before an automation's row goes (read only): drop it when its run ended or the
 * person, a staff member, a stop or a switch says so now (rule 10, the claim's own endCheck);
 * wait until 08:00 in the person's rest hours (rule 9). A run that moved on still sends its row.
 */
@Injectable()
export class AutomationBeforeSend implements BeforeSendOwner, OnModuleInit {
  constructor(
    // forwardRef: whatsapp imports the numbers module, which holds this one.
    @Inject(forwardRef(() => BeforeSendRegistry)) private readonly registry: BeforeSendRegistry,
    private readonly repo: AutomationJobRepo,
    private readonly reads: PassReads,
  ) {}

  onModuleInit(): void {
    this.registry.register('automation', this);
  }

  async beforeSend(row: BeforeSendRow, now = new Date()): Promise<BeforeSendVerdict> {
    if (!(await this.reads.sectionOn())) return { kind: 'drop', reason: 'section_off' };
    const seen = await this.seen(row.originId, now);
    if (seen === null) return OVER;
    const ctx = { now, sectionOn: true, followUpsOn: await this.reads.followUpsOn() };
    const reason = endCheck({ ...seen, ctx });
    if (reason !== null) return { kind: 'drop', reason };
    const rest = restEndsAt(now, seen.facts.zone);
    return rest === null ? { kind: 'send' } : { kind: 'wait', until: rest };
  }

  /** The run and its facts; null when the row has no run or the run is over. */
  private async seen(runId: string | null, now: Date): Promise<Seen | null> {
    const found = runId === null ? null : await this.repo.runOf(runId);
    if (found === null || GONE.includes(found.state)) return null;
    const id = found.run.run_id;
    const facts = (await this.repo.facts([id], await this.reads.dayStart(now))).get(id);
    return facts === undefined ? null : { run: found.run, facts };
  }
}
