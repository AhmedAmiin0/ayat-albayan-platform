import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { BooksSettings } from '@/modules/teaching/student-recordings/lesson-books/store';
import { BOOK_SANDBOX, type BookSandbox } from './book-sandbox.port';
import { BookRenderer } from './book-renderer';
import { RenderRepo } from './render.repo';
import type { RenderClaim } from './render.types';

// poll: a kick lost while the worker restarts, and a claim left by a crash, are picked up here.
const POLL_MS = 60_000;
/** Not on boot: every API test boots AppModule. */
const FIRST_RUN_MS = 45_000;
/** A 400-page book renders in minutes; a claim this old was left by a crash or a deploy. */
const STALE_MS = 30 * 60_000;

export interface RenderSummary {
  ready: number;
  failed: number;
  retry: number;
  skipped: number;
}
type Ended = keyof RenderSummary;

/**
 * books.render (docs/74): each uploaded book version becomes page images once. The singleton key
 * book:<id>:<version> is the row's claim: a book already ready or failed is not queued, so a
 * repeat does nothing new. A sandbox that is down or busy leaves the book queued for the next
 * run; a locked, broken or too long file ends failed with its reason.
 */
@BackgroundJob({ name: 'book-render', kick: 'kick' })
@Injectable()
export class BookRenderJob extends TickerJob {
  private readonly log = new Logger(BookRenderJob.name);
  protected readonly ticker = new Ticker({
    name: BookRenderJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: POLL_MS,
    run: () => this.runOnce(),
    timer: 'kick',
  });

  constructor(
    private readonly repo: RenderRepo,
    private readonly renderer: BookRenderer,
    @Inject(BOOK_SANDBOX) private readonly sandbox: BookSandbox,
    private readonly settings: BooksSettings,
  ) {
    super();
  }

  /** Run now: after an upload or a retry, instead of the next tick. */
  kick(): Promise<void> {
    return this.ticker.kick();
  }

  /** One pass over the queue. Never throws. */
  async runOnce(now = new Date()): Promise<RenderSummary> {
    const summary: RenderSummary = { ready: 0, failed: 0, retry: 0, skipped: 0 };
    try {
      if (!(await this.repo.hasWork()) || !(await this.sandbox.ready())) return summary;
      const staleBefore = new Date(now.getTime() - STALE_MS);
      for (const id of await this.repo.queuedIds()) {
        summary[await this.process(id, { now, staleBefore })] += 1;
      }
    } catch (e) {
      this.log.error(`book render run aborted: ${errorMessage(e)}`);
    }
    return summary;
  }

  private async process(id: string, times: { now: Date; staleBefore: Date }): Promise<Ended> {
    const claim = await this.repo.claim(id, times);
    if (!claim) return 'skipped';
    try {
      return await this.render(claim);
    } catch (e) {
      this.log.warn(`book:${id}:${claim.version} left queued: ${errorMessage(e)}`);
      await this.repo.release(id);
      return 'retry';
    }
  }

  private async render(claim: RenderClaim): Promise<Ended> {
    const { books_max_pages: maxPages } = await this.settings.read();
    const outcome = await this.renderer.render({ claim, maxPages });
    const book = { id: claim.id, version: claim.version };
    await this.repo.finish(book, { outcome, now: new Date() });
    this.log.log(`book:${claim.id}:${claim.version} ${outcome.status}`);
    return outcome.status;
  }
}
