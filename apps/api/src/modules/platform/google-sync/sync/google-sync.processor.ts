import { Injectable, Logger } from '@nestjs/common';
import {
  classify,
  errorText,
  MAX_ATTEMPTS,
  retryDelayMs,
} from '@/modules/platform/google-sync/http/backoff';
import { GoogleConnection } from '@/modules/platform/google-sync/oauth/google-connection';
import { GoogleData } from '@/modules/platform/google-sync/google-data';
import type { ItemResult, SyncItem } from './google-items.types';
import { GoogleWriters } from './google-writers';
import type { WriteCtx } from './write-context';

/**
 * ponytail: 25 a pass is far above a few dozen lessons and reports a day; the pass loops while
 * full.
 */
const BATCH = 25;

interface PassSummary {
  claimed: number;
  synced: number;
  skipped: number;
  gone: number;
  failed: number;
  retried: number;
  stopped: boolean;
}

type StopReason = 'switched' | 'auth' | 'config';

function emptySummary(): PassSummary {
  return { claimed: 0, synced: 0, skipped: 0, gone: 0, failed: 0, retried: 0, stopped: false };
}

/**
 * One outbox pass (docs/24 §3): nothing while sync is OFF; dry_run plans every item with NO Google
 * call; live writes through the connected client. 429/5xx retry with jittered backoff (5 attempts),
 * invalid_grant disconnects and stops the pass (the claimed rows go back untouched). Each finish
 * matches its claim token, so an item re-queued meanwhile is processed again with the new data.
 */
@Injectable()
export class GoogleSyncProcessor {
  private readonly log = new Logger(GoogleSyncProcessor.name);

  constructor(
    private readonly data: GoogleData,
    private readonly connection: GoogleConnection,
    private readonly writers: GoogleWriters,
  ) {}

  private readonly onStop: Record<StopReason, () => Promise<void>> = {
    switched: () => Promise.resolve(),
    auth: () => this.connection.authFailed(),
    config: () => this.connection.configFailed(),
  };

  async runOnce(): Promise<PassSummary> {
    const out = emptySummary();
    const ctx = await this.context();
    if (!ctx) return out;
    const claimed = await this.data.items.claim(BATCH);
    out.claimed = claimed.length;
    await this.pass(claimed, { ctx, out });
    await this.recordRun(ctx, out);
    return out;
  }

  private async context(): Promise<WriteCtx | null> {
    const s = await this.data.settings.read();
    if (!s.enabled) return null;
    if (s.mode !== 'live') return { live: false };
    const google = await this.connection.client();
    return google ? { live: true, google } : null;
  }

  private async pass(claimed: SyncItem[], run: { ctx: WriteCtx; out: PassSummary }): Promise<void> {
    for (const [i, item] of claimed.entries()) {
      // An OFF or a switch to dry_run applies at once (uncached, raw SQL too), not after the rest
      // of a 25-item batch.
      const result = (await this.sameMode(run.ctx.live))
        ? await this.one(item, run.ctx)
        : 'switched';
      if (typeof result === 'string') {
        run.out.stopped = true;
        return this.stop(claimed.slice(i), result);
      }
      await this.settle(item, result);
      run.out[result.state === 'retry' ? 'retried' : result.state] += 1;
    }
  }

  private async stop(rest: SyncItem[], reason: StopReason): Promise<void> {
    for (const item of rest) await this.data.items.release(item);
    await this.onStop[reason]();
  }

  private async settle(item: SyncItem, result: ItemResult): Promise<void> {
    await this.data.items.finish(item, result);
    if (item.kind !== 'report_pdf' || result.state !== 'synced') return;
    await this.data.items.requeueReportRows({
      reportId: item.subject_id,
      studentId: item.student_id,
    });
  }

  private async recordRun(ctx: WriteCtx, out: PassSummary): Promise<void> {
    const ok = ctx.live && !out.stopped && out.claimed > 0;
    await this.data.account.update({
      last_run_at: new Date().toISOString(),
      ...(ok ? { last_error: null } : {}),
    });
    if (out.claimed) this.log.log(`google sync pass: ${JSON.stringify(out)}`);
  }

  private async sameMode(live: boolean): Promise<boolean> {
    const now = await this.data.settings.fresh();
    return now.enabled && (now.mode === 'live') === live;
  }

  private async one(item: SyncItem, ctx: WriteCtx): Promise<ItemResult | 'auth' | 'config'> {
    try {
      await this.data.items.touch(item);
      return await this.writers.of(item.kind).write(item, ctx);
    } catch (e) {
      const cls = classify(e);
      if (cls === 'auth' || cls === 'config') return cls;
      const attempts = item.attempts + 1;
      const error = errorText(e);
      this.log.warn(`google sync ${item.kind} ${item.id} attempt ${attempts}: ${error}`);
      if (cls === 'fatal' || attempts >= MAX_ATTEMPTS) return { state: 'failed', error, attempts };
      return { state: 'retry', error, attempts, at: new Date(Date.now() + retryDelayMs(attempts)) };
    }
  }
}
