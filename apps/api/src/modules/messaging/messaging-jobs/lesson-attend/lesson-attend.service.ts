import { Inject, Injectable } from '@nestjs/common';
import { PushService } from '@/common/push/push.service';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { reminderRules } from '@/modules/messaging/reminders';
import { attendTargets } from './lesson-attend.plan';
import { LessonAttendRepo } from './lesson-attend.repo';
import { LessonAttendSettings } from './lesson-attend.settings';

export interface LessonAttendSummary {
  /** Open lessons read within the lead time. */
  lessons: number;
  /** Push targets handed to PushService (a repeat is a no-op there: its dedup key). */
  targets: number;
}

const MIN_MS = 60_000;
const NONE: LessonAttendSummary = { lessons: 0, targets: 0 };

/**
 * One sweep of the attendance ask and rings (docs/76 §5): off unless lesson_attend_ring_enabled.
 * The ask's lead is the lesson reminder's (reminderRules); unreadable rules send nothing, since
 * the lead time is unknown. PushService applies each kind's rule and dedup key (rule 8).
 */
@Injectable()
export class LessonAttendService {
  constructor(
    @Inject(LessonAttendRepo) private readonly repo: LessonAttendRepo,
    @Inject(LessonAttendSettings) private readonly settings: LessonAttendSettings,
    @Inject(NotificationPolicy) private readonly policy: NotificationPolicy,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  async runOnce(now: Date): Promise<LessonAttendSummary> {
    const s = await this.settings.read();
    const snap = s.lesson_attend_ring_enabled ? await this.policy.snapshot() : null;
    if (!snap) return NONE;
    const timing = {
      now,
      askLeadMin: reminderRules(snap).minutesBefore,
      firstMin: s.lesson_ring_first_min,
      secondMin: s.lesson_ring_second_min,
    };
    const reach = Math.max(timing.askLeadMin, timing.firstMin) * MIN_MS;
    const lessons = await this.repo.upcoming({ now, until: new Date(now.getTime() + reach) });
    const targets = lessons.flatMap((l) => attendTargets(l, timing));
    for (const target of targets) await this.push.notifyProfiles(target);
    return { lessons: lessons.length, targets: targets.length };
  }
}
