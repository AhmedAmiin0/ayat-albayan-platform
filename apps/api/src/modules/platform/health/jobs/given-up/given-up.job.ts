import { Inject, Injectable } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { GivenUpAlerts } from './given-up-alerts';

/** Soon after boot, not at once: every API test boots AppModule. */
export const GIVEN_UP_FIRST_MS = 45_000;
// poll: the transport that gave an event up cannot carry the news of it. Seldom, because
// `parked_at` has no index and the same find rings only once a day.
export const GIVEN_UP_EVERY_MS = 15 * 60_000;

/** In the worker: tells the admins which kinds of event were given up. */
@BackgroundJob({ name: 'given-up-watch' })
@Injectable()
export class GivenUpJob extends TickerJob {
  protected readonly ticker = new Ticker({
    name: GivenUpJob.name,
    firstMs: GIVEN_UP_FIRST_MS,
    everyMs: GIVEN_UP_EVERY_MS,
    run: () => this.runOnce(),
  });

  // @Inject(Class): the class is a value here (DI), not only a type (docs/31b §3.2).
  constructor(@Inject(GivenUpAlerts) private readonly alerts: GivenUpAlerts) {
    super();
  }

  runOnce(now = new Date()): Promise<void> {
    return this.alerts.check(now);
  }
}
