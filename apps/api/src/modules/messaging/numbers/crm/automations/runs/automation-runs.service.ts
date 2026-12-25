import type { AutomationRuns, AutomationRunsQuery } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { AutomationsAccess } from '@/modules/messaging/numbers/crm/automations/access';
import {
  AutomationRunsRepo,
  AutomationsRepo,
} from '@/modules/messaging/numbers/crm/automations/store';
import { CrmContactsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { cursorOf, nextCursor, toRunRows } from './runs-page';

const PAGE = 25;

/** The run log and the staff stop for one client. */
@Injectable()
export class AutomationRunsService {
  constructor(
    private readonly access: AutomationsAccess,
    private readonly automations: AutomationsRepo,
    private readonly runs: AutomationRunsRepo,
    private readonly contacts: CrmContactsRepo,
  ) {}

  async page(user: AuthUser, id: string, query: AutomationRunsQuery): Promise<AutomationRuns> {
    this.access.assertManage(user);
    if ((await this.automations.read(id)) === null) throw notFound('automation_not_found');
    const after = cursorOf(query.cursor);
    const found = await this.runs.page({
      automationId: id,
      state: query.state ?? null,
      after,
      limit: PAGE + 1,
    });
    const shown = found.slice(0, PAGE);
    const names = this.access.readsNames(user)
      ? await this.runs.names(shown.map((r) => r.contact_id))
      : null;
    return { items: toRunRows(shown, names), next_cursor: nextCursor(found, PAGE) };
  }

  async open(user: AuthUser, contactId: string): Promise<{ open: boolean }> {
    await this.seen(user, contactId);
    return { open: (await this.runs.openCount(contactId)) > 0 };
  }

  async stop(user: AuthUser, contactId: string): Promise<{ ended: number }> {
    await this.seen(user, contactId);
    return { ended: await this.runs.stopForContact(contactId, user.id) };
  }

  /** inbox.send, and a contact the caller may see; any other id answers 404 (no probing). */
  private async seen(user: AuthUser, contactId: string): Promise<void> {
    this.access.assertSends(user);
    const [visible] = await this.contacts.visible(user.id, [contactId]);
    if (visible === undefined) throw notFound('contact_not_found');
  }
}
