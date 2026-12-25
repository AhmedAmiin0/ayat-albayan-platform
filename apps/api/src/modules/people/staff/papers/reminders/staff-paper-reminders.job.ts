import { Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { HrPartGate } from '@/modules/people/staff/gate';
import { StaffPaperReminders } from './staff-paper-reminders';

/** Every hour, so a restart or a failed run costs the day's reminders an hour at most. */
const EVERY_MS = 3_600_000;
/** Not on boot: every API test boots AppModule. */
const FIRST_RUN_MS = 11 * 60_000;

@BackgroundJob({ name: 'staff-paper-reminders' })
@Injectable()
export class StaffPaperRemindersJob extends TickerJob {
  private readonly log = new Logger(StaffPaperRemindersJob.name);
  protected readonly ticker = new Ticker({
    name: StaffPaperRemindersJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  constructor(
    private readonly gate: HrPartGate,
    private readonly reminders: StaffPaperReminders,
  ) {
    super();
  }

  /** Never throws; how many notices went out. */
  async runOnce(): Promise<number> {
    try {
      return (await this.gate.on('staff_file')) ? await this.reminders.run() : 0;
    } catch (e) {
      this.log.error(`staff paper reminders failed: ${String(e)}`);
      return 0;
    }
  }
}
