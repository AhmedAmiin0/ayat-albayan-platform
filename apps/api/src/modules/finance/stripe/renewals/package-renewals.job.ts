import { errorMessage } from '@ab/core';
import { Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import type { RenewalMode } from './renewals.types';
import { RenewalModes, RenewalRun } from './run';
import { RenewalsRepo } from './store';

const EVERY_MS = 60_000;
/** The balances of every package are read for it, so it runs less often than the steps. */
const NOTE_EVERY_MS = 5 * 60_000;

/** Takes every finished package one step further (docs/30 §6). */
@BackgroundJob({ name: 'package-renewals' })
@Injectable()
export class PackageRenewalsJob extends TickerJob {
  private readonly log = new Logger(PackageRenewalsJob.name);
  private notedAt = 0;
  protected readonly ticker = new Ticker({
    name: PackageRenewalsJob.name,
    firstMs: EVERY_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  constructor(
    private readonly modes: RenewalModes,
    private readonly rows: RenewalsRepo,
    private readonly run: RenewalRun,
  ) {
    super();
  }

  /** Never throws. */
  async runOnce(now = new Date()): Promise<void> {
    try {
      const mode = await this.modes.current();
      if (!mode) return;
      await this.note(mode, now);
      await this.run.all(mode, now);
    } catch (e) {
      this.log.error(`package renewals aborted: ${errorMessage(e)}`);
    }
  }

  private async note(mode: RenewalMode, now: Date): Promise<void> {
    if (now.getTime() - this.notedAt < NOTE_EVERY_MS) return;
    await this.rows.note(mode !== 'off');
    this.notedAt = now.getTime();
  }
}
