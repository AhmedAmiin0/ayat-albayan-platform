import { Injectable } from '@nestjs/common';
import { ruleOf } from '@/common/rules/rule-of';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { FollowUpsSettings } from './follow-ups.settings';

/**
 * Whether FollowUpsJob writes to leads now: automatic messages on and the follow_up_slots rule on
 * and read, the job's own gate (FollowUpsJob.runOnce). The automations read it so the two never
 * write to the same new client (docs/77-crm-automations-plan rule 13).
 */
@Injectable()
export class FollowUpTiming {
  constructor(
    private readonly settings: FollowUpsSettings,
    private readonly policy: NotificationPolicy,
  ) {}

  async on(): Promise<boolean> {
    const { auto_messages_enabled: auto } = await this.settings.read();
    if (!auto) return false;
    const snap = await this.policy.snapshot();
    return snap !== null && ruleOf(snap, 'follow_up_slots').enabled;
  }
}
