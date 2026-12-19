import { Injectable } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';
import { CrmInboxJobsRepo } from '@/modules/messaging/numbers/crm/inbox/store';

/** Not on boot: every API test boots AppModule. */
const FIRST_RUN_MS = 30_000;
const EVERY_MS = 60_000;

// poll: a snooze ends at a time; no event fires then, so a timer wakes the due chats.
/**
 * Due snoozes back to open (docs/77-crm-inbox-plan), each with conversation.status_changed deduped
 * by 'inbox-wake:<id>:<snoozed_until>' in SQL; nothing while the inbox section is off.
 */
@BackgroundJob({ name: 'inbox-snooze-wake' })
@Injectable()
export class InboxSnoozeWakeJob extends TickerJob {
  protected readonly ticker = new Ticker({
    name: InboxSnoozeWakeJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  constructor(
    private readonly gate: CrmSectionGate,
    private readonly repo: CrmInboxJobsRepo,
  ) {
    super();
  }

  /** The woken chats; none while off. */
  async runOnce(now = new Date()): Promise<string[]> {
    if (!(await this.gate.on('inbox'))) return [];
    return this.repo.wake(now.toISOString());
  }
}
