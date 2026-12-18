import type { TablesUpdate } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, rows } from '@/common/db/errors';
import type { RenderClaim, RenderOutcome } from './render.types';

/** A run reads at most this many queued books; the next tick takes the rest. */
const BATCH = 5;

interface BookVersion {
  id: string;
  version: string;
}

interface ClaimTimes {
  now: Date;
  /** A claim stamped before this belongs to a worker that died mid-render. */
  staleBefore: Date;
}

const endingOf = (o: RenderOutcome): TablesUpdate<'lesson_books'> =>
  o.status === 'ready'
    ? { status: o.status, page_count: o.pageCount, files_path: o.filesPath }
    : { status: o.status, failure_reason: o.reason };

/**
 * The render queue is lesson_books itself (migration 20261220000130): «uploaded» and «retry» stamp
 * render_queued_at, a claim stamps render_claimed_at, and the render ends ready or failed. Every
 * change is a compare-and-set, so two workers never render the same book version at once.
 */
@Injectable()
export class RenderRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The idle tick's one read (partial index lesson_books_render_queue_idx). */
  async hasWork(): Promise<boolean> {
    const q = this.db.from('lesson_books').select('id').eq('status', 'processing');
    return rows(await q.not('render_queued_at', 'is', null).limit(1)).length > 0;
  }

  /** Oldest first. */
  async queuedIds(): Promise<string[]> {
    const q = this.db.from('lesson_books').select('id').eq('status', 'processing');
    const queued = q.not('render_queued_at', 'is', null).order('render_queued_at');
    return rows(await queued.limit(BATCH)).map((r) => r.id);
  }

  /** The book and its version, or null when another worker holds it or it is done. */
  async claim(id: string, times: ClaimTimes): Promise<RenderClaim | null> {
    const stale = times.staleBefore.toISOString();
    const q = this.db
      .from('lesson_books')
      .update({ render_claimed_at: times.now.toISOString() })
      .eq('id', id)
      .eq('status', 'processing')
      .not('render_queued_at', 'is', null)
      .or(`render_claimed_at.is.null,render_claimed_at.lt.${stale}`);
    const row = maybe(await q.select('id, version, source_path').maybeSingle());
    if (!row?.version || !row.source_path) return null;
    return { id: row.id, version: row.version, sourcePath: row.source_path };
  }

  /** Only the version claimed, only while still processing (a retry cannot overtake it). */
  async finish(book: BookVersion, end: { outcome: RenderOutcome; now: Date }): Promise<void> {
    const values = { failure_reason: null, ...endingOf(end.outcome), render_claimed_at: null };
    const update = { ...values, updated_at: end.now.toISOString() };
    const q = this.db.from('lesson_books').update(update).eq('id', book.id);
    done(await q.eq('version', book.version).eq('status', 'processing'));
  }

  /** Rows still waiting for their file since before `before` end failed: it cannot come now. */
  async failAbandoned(input: { before: Date; reason: string; now: Date }): Promise<void> {
    const failed = { status: 'failed', failure_reason: input.reason };
    const update = { ...failed, updated_at: input.now.toISOString() };
    const q = this.db.from('lesson_books').update(update).eq('status', 'processing');
    done(await q.is('render_queued_at', null).lt('created_at', input.before.toISOString()));
  }

  /** The sandbox did not answer: queued again for the next run. */
  async release(id: string): Promise<void> {
    const q = this.db.from('lesson_books').update({ render_claimed_at: null }).eq('id', id);
    done(await q.eq('status', 'processing'));
  }
}
