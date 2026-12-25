import { Injectable } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { AnswersRepo } from '@/modules/messaging/numbers/crm/ai/store';

/** Not on boot: every API test boots AppModule. */
const FIRST_RUN_MS = 10 * 60_000;
const EVERY_MS = 24 * 60 * 60_000;
/** crm_ai_answers_purge empties at most this many rows per call. */
const BATCH = 5000;
const MAX_ROUNDS = 20;

// poll: a text turns 90 days old at a time; no event fires then, so a daily timer empties it.
/**
 * Drafts keep their text 90 days (docs/77 §8), then crm_ai_answers_purge empties it in batches;
 * counts and tokens stay. It runs while the section is off too: switching off keeps no text longer.
 */
@BackgroundJob({ name: 'crm-answers-purge' })
@Injectable()
export class AnswersPurgeJob extends TickerJob {
  protected readonly ticker = new Ticker({
    name: AnswersPurgeJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  constructor(private readonly answers: AnswersRepo) {
    super();
  }

  /** Batches of the SQL's size until one comes back short; bounded so a run always ends. */
  runOnce(): Promise<number> {
    return this.drain(1, 0);
  }

  private async drain(round: number, total: number): Promise<number> {
    const emptied = await this.answers.purge();
    const done = emptied < BATCH || round >= MAX_ROUNDS;
    return done ? total + emptied : this.drain(round + 1, total + emptied);
  }
}
