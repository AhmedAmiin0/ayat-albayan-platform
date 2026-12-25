import type { AcademyClock } from '@ab/shared';
import { addDays, hhmmIn, localDateIn } from '@ab/time';
import { Injectable } from '@nestjs/common';
import { PushService } from '@/common/push/push.service';
import { PaperNoticesRepo } from '@/modules/people/staff/papers/store';
import { StaffClock, StaffKindsRepo } from '@/modules/people/staff/records';
import { dueNotices, keysOf, untold } from './due-notices';

/** Nobody's phone rings at night: the day's reminders wait for the academy's morning. */
const MORNING = '08:00';
/** Wider than any reminder day and than the days a missed one is caught up. */
const LOOK_BACK_DAYS = 31;
const LOOK_AHEAD_DAYS = 366;

const isMorning = ({ now, tz }: AcademyClock): boolean => hhmmIn(now, tz) >= MORNING;

/** Reminds of the papers and contracts that end (docs/81-hr.md §6), each once a reminder day. */
@Injectable()
export class StaffPaperReminders {
  constructor(
    private readonly notices: PaperNoticesRepo,
    private readonly kinds: StaffKindsRepo,
    private readonly clock: StaffClock,
    private readonly push: PushService,
  ) {}

  /** How many notices went out. */
  async run(): Promise<number> {
    const clock = await this.clock.read();
    const open = isMorning(clock) ? await this.open(clock) : [];
    for (const notice of open) await this.push.notifyProfiles(notice);
    return open.length;
  }

  private async open(clock: AcademyClock) {
    const today = localDateIn(clock.now, clock.tz);
    const days = { from: addDays(today, -LOOK_BACK_DAYS), until: addDays(today, LOOK_AHEAD_DAYS) };
    const [people, kinds, holders] = await Promise.all([
      this.notices.ending(days),
      this.kinds.all(),
      this.notices.holders(),
    ]);
    const due = dueNotices({ people, kinds, holders }, clock);
    return untold(due, await this.notices.told(due.flatMap(keysOf)));
  }
}
