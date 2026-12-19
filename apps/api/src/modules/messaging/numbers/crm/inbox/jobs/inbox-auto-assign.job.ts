import { Injectable } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';
import { CrmInboxJobsRepo } from '@/modules/messaging/numbers/crm/inbox/store';
import { assignPlan } from './assign-plan';
import { InboxJobsSettings } from './inbox-jobs.settings';

/** Not on boot: every API test boots AppModule. */
const FIRST_RUN_MS = 45_000;
const EVERY_MS = 60_000;

// poll: the event catalogue has no «message received» event, so a timer finds new chats.
/**
 * Pending, unassigned WhatsApp chats of leads (never a family or a teacher), newest first: to the
 * lead's enabled owner, else to the available salespeople by turn (pickByTurn), while the inbox
 * section and sales_auto_assign are on. One batched claim: a chat someone claimed meanwhile is
 * skipped, and each conversation.assigned is deduped by 'inbox-auto-assign:<conversation_id>'.
 */
@BackgroundJob({ name: 'inbox-auto-assign' })
@Injectable()
export class InboxAutoAssignJob extends TickerJob {
  protected readonly ticker = new Ticker({
    name: InboxAutoAssignJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  constructor(
    private readonly gate: CrmSectionGate,
    private readonly settings: InboxJobsSettings,
    private readonly repo: CrmInboxJobsRepo,
  ) {
    super();
  }

  /** The claimed chats; none while either switch is off. */
  async runOnce(now = new Date()): Promise<string[]> {
    const [on, auto] = await Promise.all([this.gate.on('inbox'), this.settings.autoAssign()]);
    if (!on || !auto) return [];
    const [chats, turns] = await Promise.all([this.repo.unassigned(), this.repo.turns()]);
    const people = turns.map((t) => ({
      id: t.profile_id,
      available: t.available,
      lastAssignedAt: t.last_assigned_at,
    }));
    return this.repo.claimMany(assignPlan({ chats, people, serverNow: now }));
  }
}
