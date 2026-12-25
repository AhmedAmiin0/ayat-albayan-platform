import type { AutomationTest } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, notFound } from '@/common/http/errors';
import { AutomationsAccess } from '@/modules/messaging/numbers/crm/automations/access';
import { CrmAutomationsJob } from '@/modules/messaging/numbers/crm/automations/job';
import { AutomationsRepo } from '@/modules/messaging/numbers/crm/automations/store';

/** A test run of the live version, only to a phone of an active staff member (rule 16). */
@Injectable()
export class AutomationTestService {
  constructor(
    private readonly access: AutomationsAccess,
    private readonly repo: AutomationsRepo,
    private readonly job: CrmAutomationsJob,
  ) {}

  async test(user: AuthUser, id: string, body: AutomationTest): Promise<{ run_id: string }> {
    this.access.assertManage(user);
    const result = await this.repo.test({ id, actor: user.id, contact: body.contact_id });
    if (result.result === 'not_found') throw notFound('automation_not_found');
    if (result.result !== 'ok')
      throw conflict(result.result === 'busy' ? 'already_running' : result.result);
    void this.job.kick();
    return { run_id: result.run_id };
  }
}
