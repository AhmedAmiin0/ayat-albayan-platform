import { stopReasonSchema } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { AutomationsRepo } from '@/modules/messaging/numbers/crm/automations/store';
import type { StopBells } from './run-step.types';

/**
 * automation_stopped to the admins who may manage automations (kind-permissions), once per stop:
 * PushService keys the bell row by subject, and only the call that stopped it rings (rule 8).
 */
@Injectable()
export class StopBellsService implements StopBells {
  constructor(
    private readonly automations: AutomationsRepo,
    private readonly push: PushService,
  ) {}

  async stopped(automationId: string, reason: string): Promise<void> {
    const found = await this.automations.read(automationId);
    if (found === null) return;
    await this.push.notifyAdmins('automation_stopped', {
      subject: `${automationId}:${found.version}`,
      vars: {
        name: found.name,
        reason: ar.crm.automations.stopReasons[stopReasonSchema.parse(reason)],
      },
      data: { automationId, reason },
    });
  }
}
