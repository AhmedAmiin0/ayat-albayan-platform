import { Injectable } from '@nestjs/common';
import {
  AutomationJobRepo,
  AutomationsRepo,
} from '@/modules/messaging/numbers/crm/automations/store';
import { StopBellsService } from './stop-bells';

/** More starts than this in an hour stop an automation (rule 8). */
export const STARTS_AN_HOUR = 200;
const HOUR_MS = 60 * 60_000;

/**
 * The 200-an-hour stop, made by the job from a count on (automation_id, started_at), so no start
 * ever waits on a hot automation row. Only the halt that stopped it rings the admins.
 */
@Injectable()
export class BusyStop {
  constructor(
    private readonly automations: AutomationsRepo,
    private readonly repo: AutomationJobRepo,
    private readonly bells: StopBellsService,
  ) {}

  async stopBusy(now: Date): Promise<void> {
    const starts = await this.automations.starts(new Date(now.getTime() - HOUR_MS));
    const busy = [...starts].filter(([, n]) => n > STARTS_AN_HOUR).map(([id]) => id);
    for (const id of busy)
      if (await this.repo.halt(id, 'too_many_starts'))
        await this.bells.stopped(id, 'too_many_starts');
  }
}
