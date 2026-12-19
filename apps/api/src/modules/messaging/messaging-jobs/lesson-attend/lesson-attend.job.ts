import { Inject, Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { LessonAttendService, type LessonAttendSummary } from './lesson-attend.service';

const MINUTE = 60_000;

/**
 * Every minute (the first pass 2 minutes after boot: every API test boots AppModule), the
 * attendance ask and rings (docs/76). Idempotent: PushService's dedup key per kind, subject and
 * profile, so a second worker or a retried pass sends nothing twice (rule 8).
 */
@BackgroundJob({ name: 'lesson-attend' })
@Injectable()
export class LessonAttendJob extends TickerJob {
  private readonly log = new Logger(LessonAttendJob.name);
  protected readonly ticker = new Ticker({
    name: LessonAttendJob.name,
    firstMs: 2 * MINUTE,
    everyMs: MINUTE,
    run: () => this.runOnce(),
  });

  constructor(@Inject(LessonAttendService) private readonly attend: LessonAttendService) {
    super();
  }

  /** One pass. Never throws. */
  async runOnce(now = new Date()): Promise<LessonAttendSummary | null> {
    try {
      return await this.attend.runOnce(now);
    } catch (e) {
      this.log.error(`lesson attend pass aborted: ${e instanceof Error ? e.message : String(e)}`);
      return null;
    }
  }
}
