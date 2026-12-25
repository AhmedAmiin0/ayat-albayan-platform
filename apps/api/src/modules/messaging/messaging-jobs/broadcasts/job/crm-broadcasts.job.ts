import { Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { BroadcastPass } from './broadcast-pass';

const FIRST_RUN_MS = 60_000;
// poll: a scheduled time, a rest hour ending and a free minute of pace have no event
const EVERY_MS = 60_000;

/**
 * The campaigns job (docs/77-crm-campaigns-plan), kicked by a start and a resume, never by its
 * own event. A failed pass is logged by name and the next minute tries again.
 */
@BackgroundJob({ name: 'crm-broadcasts', kick: 'kick' })
@Injectable()
export class CrmBroadcastsJob extends TickerJob {
  private readonly log = new Logger(CrmBroadcastsJob.name);
  protected readonly ticker = new Ticker({
    name: CrmBroadcastsJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  constructor(private readonly pass: BroadcastPass) {
    super();
  }

  kick(): Promise<void> {
    return this.ticker.kick();
  }

  async runOnce(now = new Date()): Promise<void> {
    try {
      await this.pass.once(now);
    } catch (e) {
      this.log.warn(`campaigns pass failed (${e instanceof Error ? e.name : 'error'})`);
    }
  }
}
