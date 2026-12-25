import { Injectable } from '@nestjs/common';
import { FollowUpTiming } from '@/modules/messaging/follow-ups';
import { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';
import { AutomationsDay } from './automations-day';

/** What a pass and the send check read besides the runs: the switch, the day, the follow-ups. */
@Injectable()
export class PassReads {
  constructor(
    private readonly gate: CrmSectionGate,
    private readonly day: AutomationsDay,
    private readonly timing: FollowUpTiming,
  ) {}

  sectionOn(): Promise<boolean> {
    return this.gate.on('automations');
  }

  dayStart(now: Date): Promise<Date> {
    return this.day.start(now);
  }

  followUpsOn(): Promise<boolean> {
    return this.timing.on();
  }
}
