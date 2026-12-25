import type { AutomationCreate, AutomationDetail, AutomationList } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { AutomationsAccess, PassReads } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationEditorService } from '@/modules/messaging/numbers/crm/automations/editor';
import {
  AutomationsRepo,
  toAutomationRow,
} from '@/modules/messaging/numbers/crm/automations/store';

/** GET and POST /crm/automations (automation.manage). */
@Injectable()
export class AutomationsListService {
  constructor(
    private readonly access: AutomationsAccess,
    private readonly repo: AutomationsRepo,
    private readonly reads: PassReads,
    private readonly editor: AutomationEditorService,
  ) {}

  async list(user: AuthUser, now = new Date()): Promise<AutomationList> {
    this.access.assertManage(user);
    const [records, starts] = await Promise.all([
      this.repo.list(),
      this.repo.starts(await this.reads.dayStart(now)),
    ]);
    const items = records.map((r) => toAutomationRow(r, starts.get(r.id) ?? 0));
    return { items, server_now: now.toISOString() };
  }

  async create(user: AuthUser, body: AutomationCreate): Promise<AutomationDetail> {
    this.access.assertManage(user);
    const draft = {
      name: body.name,
      trigger: null,
      steps: [],
      once: true,
      include_families: false,
      sender_key: null,
    };
    const id = await this.repo.create(user.id, draft);
    return this.editor.read(user, id);
  }
}
