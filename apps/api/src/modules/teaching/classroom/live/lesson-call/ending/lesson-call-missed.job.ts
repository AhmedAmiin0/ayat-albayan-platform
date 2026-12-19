import { Inject, Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { LessonRingEnder } from './lesson-ring.ender';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/**
 * Every minute (the first pass 2 minutes after boot: every API test boots AppModule), the rings
 * whose time ran out become missed, with the callee's notice and the cancel (docs/79 §2).
 * Idempotent: a ring ends once (state = 'ringing'), and the notice is keyed per ring (rule 8).
 */
@BackgroundJob({ name: 'lesson-call-missed' })
@Injectable()
export class LessonCallMissedJob extends TickerJob {
  private readonly log = new Logger(LessonCallMissedJob.name);
  protected readonly ticker = new Ticker({
    name: LessonCallMissedJob.name,
    firstMs: 2 * MINUTE,
    everyMs: MINUTE,
    run: () => this.runOnce(),
  });

  constructor(@Inject(LessonRingEnder) private readonly ender: LessonRingEnder) {
    super();
  }

  /** One pass: how many rings it marked missed. Never throws. */
  async runOnce(now = new Date()): Promise<number | null> {
    try {
      return await this.ender.expire(now);
    } catch (e) {
      this.log.error(
        `lesson call missed pass aborted: ${e instanceof Error ? e.message : String(e)}`,
      );
      return null;
    }
  }
}
