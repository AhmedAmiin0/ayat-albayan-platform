import { Ticker } from '@/common/jobs';
import type { SendGate } from '@/modules/messaging/whatsapp/gate/send-gate';
import type { MessageWorker } from '@/modules/messaging/whatsapp/sender/message.worker';
import type { SendOutcome } from '@/modules/messaging/whatsapp/sender/message.job';
import { emptySummary, type SendSummary } from '@/modules/messaging/whatsapp/sender/pass';
import { SENDER_FIRST_RUN_MS } from '@/modules/messaging/whatsapp/sender/sender-timing';
import { CLOSED, switchesOf, type PassItem } from './drain-lanes';
import type { LaneLocks } from './lane-locks';
import { laneOfRow, type Lane } from './lanes';
import { phonePool, type Step } from './phone-pool';

/** At most one slow pass every this many ms. */
export const SLOW_EVERY_MS = 15_000;

interface SlowDeps {
  gate: SendGate;
  worker: MessageWorker;
  /** Shared with the chat and main drains: a slow row holds a number for one send at most. */
  locks: LaneLocks;
  /** One indexed read: is any slow row due? */
  waiting: (now: Date) => Promise<boolean>;
  /** Is any chat or main row of this lane due and sendable now (as due() reads them)? */
  anyDue: (now: Date, lane: Lane) => Promise<boolean>;
  /** The due slow rows (SLOW_BATCH) with their template, route and lock key. */
  items: (now: Date) => Promise<PassItem[]>;
}

/**
 * The slow lane (send_lane = 'slow', any line): rows a job wrote that may wait. Before EACH row
 * the switches are read and the row's lane is asked again; while a chat or main row of it is due
 * the pass ends, so a lesson reminder never waits behind a campaign.
 */
export class SlowLane {
  private readonly ticker: Ticker;

  constructor(private readonly deps: SlowDeps) {
    this.ticker = new Ticker({
      name: 'MessageSender:slow',
      firstMs: SENDER_FIRST_RUN_MS,
      everyMs: SLOW_EVERY_MS, // poll: pace is a time
      run: () => this.run(new Date()),
    });
  }

  start(firstMs: number): void {
    this.ticker.start({ firstMs, everyMs: SLOW_EVERY_MS });
  }

  stop(): Promise<void> {
    return this.ticker.stop();
  }

  async run(now: Date): Promise<SendSummary> {
    const summary = emptySummary();
    if (!(await this.deps.waiting(now))) return summary;
    const items = await this.deps.items(now);
    const phoneOf = (item: PassItem): string => item.job.row.phone_e164;
    await phonePool({ items, size: 1, phoneOf, step: (item) => this.one(item, summary) });
    return summary;
  }

  private async one(item: PassItem, summary: SendSummary): Promise<Step> {
    const outcome = await this.deps.locks.run(item.pause ?? '', () => this.send(item));
    if (outcome === null) return 'closed';
    summary[outcome] += 1;
    return outcome === 'paused' ? 'closed' : 'next';
  }

  /**
   * Under the number's lock: the switches, the other lanes and «now» are read after any wait for
   * it, so a reminder that fell due meanwhile still goes first. null = the pass ends here.
   */
  private async send(item: PassItem): Promise<SendOutcome | null> {
    const gate = this.ticker.stopping ? CLOSED : await switchesOf(this.deps.gate);
    if (!gate.open) return null;
    if (await this.deps.anyDue(new Date(), laneOfRow(item.job.row))) return null;
    return this.deps.worker.process({ ...item.job, now: new Date(), autoOn: gate.automaticOn });
  }
}
