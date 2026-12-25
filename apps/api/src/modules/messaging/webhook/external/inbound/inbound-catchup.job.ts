import { Injectable, Logger } from '@nestjs/common';
import { BackgroundJob } from '@/config/role/background-job';
import { Ticker, TickerJob } from '@/common/jobs';
import { EVERY_MS } from '@/modules/messaging/webhook/external/external-catchup.job';
import { kapsoChatNumbers } from '@/modules/messaging/webhook/external/kapso-numbers';
import { InboundCatchUp, type InboundCounts } from './inbound-catchup.service';
import { InboundGapAlert } from './inbound-gap.alert';
import { DayReads } from '@/modules/messaging/webhook/external/catch-up-window';

/** Not on boot (every API test boots AppModule); a minute after the outbound catch-up's first. */
const FIRST_RUN_MS = 3 * 60_000;

/**
 * The inbound catch-up (incident 2026-10-30): every 10 minutes like the outbound one, single flight
 * (Ticker), each enabled Kapso chat number in turn (InboundCatchUp). Each number's runs read the
 * whole week (inboundSince `full`) until one of them read and applied it all (`complete`: no Kapso
 * or database error, no failed item, no page cap), so a deploy back-fills a gap even when the
 * webhook came back first, and a failed read is tried again next run instead of being skipped.
 * After it, the last day is re-read once an hour (DayReads) and the runs between read less.
 * Stored messages older than LATE_MS raise InboundGapAlert. Never throws.
 */
@BackgroundJob({ name: 'inbound-catch-up' })
@Injectable()
export class InboundCatchUpJob extends TickerJob {
  private readonly log = new Logger(InboundCatchUpJob.name);
  protected readonly ticker = new Ticker({
    name: InboundCatchUpJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });
  /** The numbers (wa_numbers id, legacy: line) whose full week read completed in this process. */
  private readonly fullDone = new Set<string>();
  private readonly dayReads = new DayReads();

  constructor(
    private readonly catchUp: InboundCatchUp,
    private readonly alert: InboundGapAlert,
  ) {
    super();
  }

  async runOnce(now = new Date()): Promise<InboundCounts[]> {
    const out: InboundCounts[] = [];
    for (const n of kapsoChatNumbers()) {
      const key = n.numberId ?? n.line;
      const full = !this.fullDone.has(key);
      const day = !full && this.dayReads.due(key, now);
      const counts = await this.catchUp.number(n, { now, full, day });
      if (full && counts.complete) this.fullDone.add(key);
      if (day && counts.complete) this.dayReads.done(key, now);
      const late = { count: counts.late, now };
      if (late.count > 0) await this.raise(() => this.alert.raise(n, late));
      out.push(counts);
    }
    return out;
  }

  /** An alert failure is logged; the next number still runs. */
  private async raise(work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (e) {
      this.log.error(`inbound catch-up alert failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
