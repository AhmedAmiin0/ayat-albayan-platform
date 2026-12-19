import type { CrmInboxAvailability } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { CrmInboxAccess } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxMarksRepo } from '@/modules/messaging/numbers/crm/inbox/store';

/**
 * The caller's own marks: the read mark (their unread drops to 0), the chat they have open
 * (the others' «viewing now» badge) and whether auto-assign may give them chats. Times are the
 * server's. A preview never reaches here (PreviewReadOnlyGuard refuses its writes).
 */
@Injectable()
export class CrmInboxMarksService {
  constructor(
    private readonly access: CrmInboxAccess,
    private readonly marks: CrmInboxMarksRepo,
  ) {}

  async read(input: { id: string; user: AuthUser }, now = new Date()): Promise<void> {
    await this.seen(input);
    await this.marks.read({ profile: input.user.id, id: input.id, at: now.toISOString() });
  }

  async viewing(input: { id: string; user: AuthUser }, now = new Date()): Promise<void> {
    await this.seen(input);
    await this.marks.viewing({ profile: input.user.id, id: input.id, at: now.toISOString() });
  }

  async availability(user: AuthUser, body: CrmInboxAvailability): Promise<CrmInboxAvailability> {
    this.access.viewer(user);
    await this.marks.availability({ profile: user.id, available: body.available });
    return { available: body.available };
  }

  private async seen({ id, user }: { id: string; user: AuthUser }): Promise<void> {
    await this.access.assertSees(this.access.viewer(user), id);
  }
}
