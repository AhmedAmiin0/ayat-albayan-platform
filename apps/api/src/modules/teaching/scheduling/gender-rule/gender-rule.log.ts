import { Injectable, Logger } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { GenderRuleRepo } from './gender-rule.repo';
import type { RulePlan } from './gender-rule.types';

/** What follows a changed rule. It is saved by then, so a failure here never fails the save. */
@Injectable()
export class GenderRuleLog {
  private readonly logger = new Logger(GenderRuleLog.name);

  constructor(
    private readonly audit: AuditService,
    private readonly events: GenderRuleRepo,
  ) {}

  async changed({ before, after }: Pick<RulePlan, 'before' | 'after'>, by: string): Promise<void> {
    const entry = { actorId: by, entity: 'settings', entityId: SINGLETON_ENTITY_ID };
    const steps = await Promise.allSettled([
      this.audit.record({ ...entry, action: 'gender_rule', before, after }),
      this.events.changed(by),
    ]);
    for (const step of steps.filter((s) => s.status === 'rejected')) {
      this.logger.error(`after a changed gender rule: ${String(step.reason)}`);
    }
  }
}
