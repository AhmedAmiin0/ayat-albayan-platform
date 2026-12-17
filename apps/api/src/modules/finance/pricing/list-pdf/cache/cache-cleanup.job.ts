import { errorMessage } from '@ab/core';
import { Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { PriceListPdfCacheCleanup } from './cache-cleanup';

const DAY_MS = 86_400_000;
/** Not on boot: every API test boots AppModule. */
const FIRST_RUN_MS = 40 * 60_000;

/**
 * Daily sweep of the price-list PDF cache (docs/71 Part 4). In-process timer like the other
 * retention jobs; the sweep deletes by age only, so overlapping instances are harmless.
 */
@BackgroundJob({ name: 'price-list-pdf-cache' })
@Injectable()
export class PriceListPdfCacheJob extends TickerJob {
  private readonly log = new Logger(PriceListPdfCacheJob.name);
  protected readonly ticker = new Ticker({
    name: PriceListPdfCacheJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: DAY_MS,
    run: () => this.runOnce(new Date()),
  });

  constructor(private readonly cleanup: PriceListPdfCacheCleanup) {
    super();
  }

  /** Never throws; how many cached PDFs were removed. */
  async runOnce(now: Date): Promise<number> {
    try {
      return await this.cleanup.purge(now);
    } catch (e) {
      this.log.error(`price list cache cleanup failed: ${errorMessage(e)}`);
      return 0;
    }
  }
}
