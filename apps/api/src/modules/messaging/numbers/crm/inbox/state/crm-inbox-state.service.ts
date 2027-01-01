import {
  nextStatus,
  type ConversationStatusEvent,
  type CrmInboxConversation,
  type CrmInboxPreviewRole,
  type CrmInboxState,
  type CrmInboxStatusChange,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict } from '@/common/http/errors';
import { CrmInboxAccess } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxStateRepo } from '@/modules/messaging/numbers/crm/inbox/store';
import { CrmInboxStateReader } from './crm-inbox-state.reader';
import type { AssignCall, AuditCall, StateCall, StatusCall } from './state.types';

const eventOf = (body: CrmInboxStatusChange, now: Date): ConversationStatusEvent =>
  body.action === 'snooze'
    ? { kind: 'snooze', until: body.until, server_now: now.toISOString() }
    : { kind: body.action };

/**
 * One chat's owner and status (docs/77-crm-inbox-plan Task 4). Every call first checks the caller
 * sees the chat (404 otherwise). The writes emit their events in SQL (migration 140); assign and
 * status are audited. Claiming never touches the lead's owner.
 */
@Injectable()
export class CrmInboxStateService {
  constructor(
    private readonly access: CrmInboxAccess,
    private readonly repo: CrmInboxStateRepo,
    private readonly reader: CrmInboxStateReader,
    private readonly audit: AuditService,
  ) {}

  async state(input: { id: string; user: AuthUser; as?: CrmInboxPreviewRole }) {
    const viewer = this.access.viewer(input.user, input.as);
    await this.access.assertSees(viewer, input.id);
    return this.reader.read(viewer, input.id);
  }

  /** A chat known by its phone only; one the caller may not see looks like one not started. */
  async conversation(
    { phone, user }: { phone: string; user: AuthUser },
    now = new Date(),
  ): Promise<CrmInboxConversation> {
    const viewer = this.access.viewer(user);
    const id = await this.repo.idOf(phone);
    const seen = id !== null && (await this.access.sees(viewer, id));
    return { conversation_id: seen ? id : null, server_now: now.toISOString() };
  }

  /** 409 conversation_already_assigned when someone else took it first. */
  async claim({ id, user }: StateCall): Promise<CrmInboxState> {
    const viewer = await this.seen({ id, user });
    const won = await this.repo.take({ id, profile: user.id });
    if (!won) throw conflict('conversation_already_assigned');
    return this.reader.read(viewer, id);
  }

  /** The assignee must be an enabled admin, salesperson or teacher (400 invalid_assignee). */
  async assign({ id, user, body }: AssignCall): Promise<CrmInboxState> {
    const viewer = await this.seen({ id, user });
    const to = body.profile_id;
    if (to !== null && !(await this.reader.assignable(to))) throw badRequest('invalid_assignee');
    const before = await this.reader.conversation(id);
    if (await this.repo.assign({ id, profile: to, by: user.id }))
      await this.record({
        user,
        id,
        action: 'inbox_assign',
        before: before.assignee_id,
        after: to,
      });
    return this.reader.read(viewer, id);
  }

  /** nextStatus, then a compare-and-set on the old status: 409 status_change_refused. */
  async status({ id, user, body }: StatusCall, now = new Date()): Promise<CrmInboxState> {
    const viewer = await this.seen({ id, user });
    const from = (await this.reader.conversation(id)).status;
    const step = nextStatus(from, eventOf(body, now));
    if (!step.ok) throw conflict(step.code);
    const until = body.action === 'snooze' ? body.until : null;
    const moved = await this.repo.setStatus({ id, from, to: step.status, until });
    if (!moved) throw conflict('status_change_refused');
    await this.record({ user, id, action: 'inbox_status', before: from, after: step.status });
    return this.reader.read(viewer, id);
  }

  private async seen({ id, user }: { id: string; user: AuthUser }) {
    const viewer = this.access.viewer(user);
    await this.access.assertSees(viewer, id);
    return viewer;
  }

  private record(e: AuditCall): Promise<void> {
    return this.audit.record({
      actorId: e.user.id,
      entity: 'conversations',
      entityId: e.id,
      action: e.action,
      before: { value: e.before },
      after: { value: e.after },
    });
  }
}
