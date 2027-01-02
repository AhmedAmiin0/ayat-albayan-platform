import { Injectable } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';

const EVERY_MS = 60_000;

/** Takes every finished package one step further (docs/30 §6). */
@BackgroundJob({ name: 'package-renewals' })
@Injectable()
export class PackageRenewalsJob extends TickerJob {
  protected readonly ticker = new Ticker({
    name: PackageRenewalsJob.name,
    firstMs: EVERY_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  runOnce(_now = new Date()): Promise<void> {
    throw new Error('PackageRenewalsJob is not built');
  }
}
