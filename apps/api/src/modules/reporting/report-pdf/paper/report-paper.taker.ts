import { Inject, Injectable, Logger } from '@nestjs/common';
import type { WorkEnd, WorkJob, WorkTaker } from '@/common/jobs/work';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { lookAgain } from '@/modules/reporting/report-pdf/ready/render-cutoff';
import { ReportPdfPublisher } from '@/modules/reporting/report-pdf/report-pdf.publisher';
import { ReportPdfRepo } from '@/modules/reporting/report-pdf/report-pdf.repo';
import { ReportPaperRepo } from './report-paper.repo';
import type { ReportPaperPayload, reportPaperPayload } from './report-paper.schemas';
import type { PaperTurn } from './report-paper.types';
import { reportPaper } from './report-paper.work';

type Job = WorkJob<typeof reportPaperPayload>;

const DONE: WorkEnd = { state: 'done' };

/**
 * Prints one report, stores it, queues the family's message and marks it ready, in that order: a
 * process that dies in between leaves the report waiting, the next try overwrites the same file,
 * and the message's dedup key keeps it to one.
 */
@Injectable()
export class ReportPaperTaker implements WorkTaker<typeof reportPaperPayload> {
  readonly spec = reportPaper;
  private readonly log = new Logger(ReportPaperTaker.name);

  constructor(
    @Inject(ReportPaperRepo) private readonly repo: ReportPaperRepo,
    @Inject(ReportPdfPublisher) private readonly publisher: ReportPdfPublisher,
    @Inject(NotificationPolicy) private readonly policy: NotificationPolicy,
    @Inject(ReportPdfRepo) private readonly messages: ReportPdfRepo,
  ) {}

  async take({ payload, signal }: Job): Promise<WorkEnd> {
    const paper = await this.repo.wanted(payload);
    if (!paper) return DONE;
    const now = new Date();
    // Looked at again within a minute, so a window made shorter counts for this report too.
    if (paper.from > now) {
      return { state: 'planned', due_at: lookAgain(paper.from, now).toISOString() };
    }
    const tells = await this.tells(payload);
    // Before the print: a report is never ready while it is unknown whether the family is told.
    if (tells === null) return { state: 'later', code: 'rules_unread' };
    if (await this.repo.start(payload)) await this.make(payload, { tells, signal });
    return DONE;
  }

  async gaveUp({ payload }: Job, code: string): Promise<void> {
    await this.repo.failed(payload, code);
  }

  /** Frees the browser: a few dozen reports a day do not need it resident. */
  idle(): Promise<void> {
    return this.publisher.close();
  }

  askMissing(): Promise<number> {
    return this.repo.askMissing();
  }

  /** null: the notification rules could not be read. */
  private async tells({ quiet, report_id: id }: ReportPaperPayload): Promise<boolean | null> {
    if (quiet) return false;
    const rule = await this.policy.known('report_ready');
    if (rule?.enabled === false) this.log.log(`report_ready off: report ${id} is sent to nobody`);
    return rule?.enabled ?? null;
  }

  private async make(turn: PaperTurn, how: { tells: boolean; signal: AbortSignal }): Promise<void> {
    const { tells, signal } = how;
    const mine = async (): Promise<boolean> => {
      signal.throwIfAborted();
      return (await this.repo.wanted(turn)) !== null;
    };
    // A stuck browser would hang the next try as well.
    const cut = (): void => void this.publisher.close();
    signal.addEventListener('abort', cut, { once: true });
    try {
      const printed = await this.publisher.print(turn.report_id, new Date());
      if (!(await mine())) return;
      const { path, messages } = await this.publisher.store(printed);
      if (!(await mine())) return;
      if (tells) await this.messages.queueMessages(messages);
      await this.repo.ready(turn, path);
    } finally {
      signal.removeEventListener('abort', cut);
    }
  }
}
