import { retry } from '@ab/core';
import { Injectable, Logger } from '@nestjs/common';
import { sleep } from '@/common/infra/cache/sleep';
import { NotificationPolicy } from '@/modules/messaging/notification-rules/policy/policy';
import { timerPrints } from './paper/timer-prints';
import { ReportPdfPublisher } from './report-pdf.publisher';
import { ReportPdfRepo } from './report-pdf.repo';
import type { Outcome, RunSummary } from './report-pdf.types';
import { BackgroundJob } from '@/config/role/background-job';
import { Ticker, TickerJob } from '@/common/jobs';

const POLL_MS = 60_000;
/** Soon after boot, not at once: every API test boots AppModule (as HorizonJob notes). */
const FIRST_RUN_MS = 30_000;
/** Reports per turn: the browser closes after each, so its memory never grows with the queue. */
const BATCH = 20;
/** A `rendering` row older than this was orphaned by a crash or a deploy. */
const STALE_MS = 10 * 60_000;
/** Three attempts per claim, 2 s then 8 s apart; then `failed` and the admin retries (R12). */
export const RETRY_DELAYS_MS = [2_000, 8_000] as const;

/** A full turn that made nothing is an outage: the rest of the queue waits for the next tick. */
const leftMore = (s: RunSummary): boolean =>
  s.rendered > 0 && s.rendered + s.failed + s.skipped + s.held >= BATCH;

/** The notification rules are unread: hold the report (back to pending), never fail or send it. */
export class RulesUnreadError extends Error {
  constructor() {
    super('notification rules unread: report_ready held for the next run');
  }
}

/**
 * R-REP-03 report PDF worker (docs/11 §5): claims `pending` reports one by one, renders the
 * template with Chromium, uploads reports/{student_id}/{lesson_id}.pdf (overwrite), queues the
 * report messages (the guardian's; the teacher's link once approved), then marks the claimed
 * version `ready`. Idempotent by report id + version: every state change is a compare-and-set,
 * each message is deduped per report.
 * In-process and single-flight; safe across instances because the claim is atomic per row.
 */
@BackgroundJob({ name: 'report-pdf', kick: 'kick' })
@Injectable()
export class ReportPdfJob extends TickerJob {
  private readonly log = new Logger(ReportPdfJob.name);
  protected readonly ticker = new Ticker({
    name: ReportPdfJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: POLL_MS,
    run: () => this.turn(),
    timer: 'kick',
  });
  /** Backoff wait; tests replace it. */
  wait: (ms: number) => Promise<void> = sleep;

  constructor(
    private readonly queries: ReportPdfRepo,
    private readonly publisher: ReportPdfPublisher,
    private readonly policy: NotificationPolicy,
  ) {
    super();
  }

  /** Asleep unless WORK_OFF names report.paper: taker and timer never print side by side. */
  override onApplicationBootstrap(): void {
    if (timerPrints()) super.onApplicationBootstrap();
  }

  /** Runs now, after a submit or an admin retry; during a run it queues exactly one more. */
  kick(): Promise<void> {
    return timerPrints() ? this.ticker.kick() : Promise.resolve();
  }

  /** One ticker run per turn, not a loop in one: 10 minutes without a beat ring as «stopped». */
  private async turn(): Promise<void> {
    // Not awaited: during a run, kick() returns the promise of that very run.
    if (leftMore(await this.runOnce())) void this.ticker.kick();
  }

  /** One pass over the queue. Never throws. */
  async runOnce(now = new Date()): Promise<RunSummary> {
    const summary: RunSummary = { recovered: 0, rendered: 0, failed: 0, skipped: 0, held: 0 };
    try {
      // Idle (the usual tick): one cheap read, no stale-recovery update and no pending read.
      if (!(await this.queries.hasWork())) return summary;
      summary.recovered = await this.queries.recoverStale(new Date(now.getTime() - STALE_MS));
      await this.processAll(await this.queries.pendingIds(BATCH, now), summary);
    } catch (e) {
      this.log.error(`report PDF run aborted: ${String(e)}`);
    } finally {
      if (summary.rendered + summary.failed + summary.held > 0) await this.publisher.close();
    }
    if (summary.recovered + summary.rendered + summary.failed + summary.held > 0) {
      this.log.log(`report PDFs: ${JSON.stringify(summary)}`);
    }
    return summary;
  }

  /** A stop ends it between two reports: the rest stay `pending` for the next worker. */
  private async processAll(ids: readonly string[], summary: RunSummary): Promise<void> {
    for (const id of ids) {
      if (this.ticker.stopping) return;
      summary[await this.process(id)] += 1;
    }
  }

  private async process(id: string): Promise<Outcome> {
    const version = await this.queries.claim(id);
    if (version === null) return 'skipped';
    try {
      const giveUp = (e: unknown) => e instanceof RulesUnreadError;
      await retry(() => this.publish(id, version), {
        delays: RETRY_DELAYS_MS,
        sleep: this.wait,
        giveUp,
      });
      return 'rendered';
    } catch (e) {
      if (e instanceof RulesUnreadError) {
        this.log.warn(`report ${id} v${version} held: ${e.message}`);
        await this.queries.finish({ id, version, status: 'pending' });
        return 'held';
      }
      const error = (e instanceof Error ? e.message : String(e)).slice(0, 500);
      this.log.warn(`report ${id} v${version} PDF failed: ${error}`);
      await this.queries.finish({ id, version, status: 'failed', error });
      return 'failed';
    }
  }

  /**
   * Upload, then queue the message, then `ready`: a crash in between leaves `rendering`, which the
   * stale sweep re-queues; the re-render overwrites the same object and the message insert no-ops.
   * The message only while the report_ready rule is on (off: the PDF is still ready, logged).
   * Unreadable rules throw RulesUnreadError before `ready`: process() puts the row back to
   * `pending` (not `failed`), so a later run renders and sends it once the rules read: an essential
   * row is never dropped.
   */
  private async publish(id: string, version: number): Promise<void> {
    const { path, messages } = await this.publisher.publish(id, new Date());
    const rule = await this.policy.known('report_ready');
    if (!rule) throw new RulesUnreadError();
    if (rule.enabled) await this.queries.queueMessages(messages);
    else this.log.log(`report_ready off: report ${id} v${version} not sent to the guardian`);
    if (!(await this.queries.finish({ id, version, status: 'ready', path }))) {
      this.log.log(
        `report ${id} changed while v${version} rendered; the newer version renders next`,
      );
    }
  }
}
