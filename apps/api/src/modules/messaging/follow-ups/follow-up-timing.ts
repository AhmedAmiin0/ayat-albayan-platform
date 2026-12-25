import { Injectable } from '@nestjs/common';
import { ruleOf, timingOf } from '@/common/rules/rule-of';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import type { FollowUpWindow } from './follow-up-timing.types';
import { FollowUpsSettings } from './follow-ups.settings';

/**
 * The follow-up timing the job sends by and the pipeline warns by (docs/12 §7, docs/77-crm-pipeline
 * plan «The follow-up warning»): null while settings.auto_messages_enabled or the follow_up_slots
 * rule is off or unreadable (fail closed), so neither sends nor warns then.
 */
@Injectable()
export class FollowUpTiming {
  constructor(
    private readonly settings: FollowUpsSettings,
    private readonly policy: NotificationPolicy,
  ) {}

  async read(): Promise<FollowUpWindow | null> {
    const { auto_messages_enabled: auto } = await this.settings.read();
    return auto ? this.rule() : null;
  }

  private async rule(): Promise<FollowUpWindow | null> {
    const snap = await this.policy.snapshot();
    const rule = snap && ruleOf(snap, 'follow_up_slots');
    if (!snap || !rule?.enabled) return null;
    const s = snap.settings; // a legacy value the rule schema refuses is still used as before
    return (
      timingOf(rule, 'follow_up_slots') ?? {
        hours: s.follow_up_hours,
        slots_from_hours: s.follow_up_slots_from_hours,
        slots_to_days: s.follow_up_slots_to_days,
      }
    );
  }
}
