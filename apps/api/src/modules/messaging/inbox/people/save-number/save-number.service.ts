import type { SaveNumberAnswer, SaveNumberError } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { isAdmin, isSales } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, forbidden, notFound } from '@/common/http/errors';
import type { ThreadRow } from '@/modules/messaging/inbox/threads/threads.mapper';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import { OwnNumbers } from '@/modules/messaging/numbers';
import { LeadsService, type NewLead } from '@/modules/sales/leads';

type Holder = 'guardian_id' | 'teacher_id';

const HOLDERS: readonly (readonly [Holder, SaveNumberError])[] = [
  ['guardian_id', 'family_number'],
  ['teacher_id', 'teacher_number'],
];

const refused = (code: SaveNumberError) => conflict(code);

/** The base role, since a teacher holds inbox.read too. */
function assertSaver(user: AuthUser): void {
  if (!isAdmin(user) && !isSales(user)) throw forbidden('save_number_forbidden');
}

function assertUnheld(thread: ThreadRow): void {
  const holder = HOLDERS.find(([column]) => thread[column]);
  if (holder) throw refused(holder[1]);
}

/**
 * Born paused, so no follow-up ever goes to a number that never wrote: only the admin starts them.
 * Sales keep the chat they save; the admin's save leaves the owner to auto-assign.
 */
const bornOf = (user: AuthUser) => ({
  created_by: user.id,
  assigned_to: isSales(user) ? user.id : null,
  follow_up_paused: true,
  follow_up_paused_by: 'admin',
});

/** Staff make the number of a chat the academy started a lead (R-LEAD-01); nothing is sent. */
@Injectable()
export class SaveNumberService {
  constructor(
    private readonly threads: ThreadsRepo,
    private readonly own: OwnNumbers,
    private readonly leads: LeadsService,
    private readonly audit: AuditService,
  ) {}

  /**
   * The chat is asked first, so a number without one never tells whose it is. A lead comes before
   * its family: a converted family has both.
   */
  async save(phone: string, user: AuthUser): Promise<SaveNumberAnswer> {
    assertSaver(user);
    const thread = await this.threads.thread(phone);
    if (!thread) throw notFound('thread_not_found' satisfies SaveNumberError);
    if (await this.own.has(phone)) throw refused('own_number');
    if (thread.lead_id) return { lead_id: thread.lead_id, created: false };
    assertUnheld(thread);
    const { last_inbound_at } = thread;
    return this.write({ phone_e164: phone, last_inbound_at, ...bornOf(user) }, user.id);
  }

  private async write(row: NewLead, actorId: string): Promise<SaveNumberAnswer> {
    const saved = await this.leads.saveOnce(row);
    if (!saved) throw refused('not_a_customer');
    const { lead, created } = saved;
    if (created)
      await this.audit.record({
        actorId,
        entity: 'leads',
        entityId: lead.id,
        action: 'saved_from_chat',
        after: { assigned_to: lead.assigned_to },
      });
    return { lead_id: lead.id, created };
  }
}
