import { PRESENCE_RECENT_MS, type CrmInboxState } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { ownerFor, personOf, type CrmViewer } from '@/modules/messaging/numbers/crm/inbox/access';
import {
  CrmInboxRepo,
  CrmInboxStateRepo,
  type CrmConversation,
} from '@/modules/messaging/numbers/crm/inbox/store';

/** A teacher (or a teacher preview) never sees a deal, so never the lead's owner. */
const seesLeadOwner = (viewer: CrmViewer): boolean => viewer.role !== 'teacher';

/**
 * GET …/:id and every write's answer: status, owner, who else has it open (fresh within the
 * presence window) and the lead's owner apart, which the inbox never changes.
 */
@Injectable()
export class CrmInboxStateReader {
  constructor(
    private readonly state: CrmInboxStateRepo,
    private readonly names: CrmInboxRepo,
  ) {}

  async conversation(id: string): Promise<CrmConversation> {
    const conv = await this.state.conversation(id);
    if (!conv) throw notFound('conversation_not_found');
    return conv;
  }

  /** An enabled admin, salesperson or teacher. */
  async assignable(profile: string): Promise<boolean> {
    return (await this.names.staff([profile])).has(profile);
  }

  async read(viewer: CrmViewer, id: string, now = new Date()): Promise<CrmInboxState> {
    const conv = await this.conversation(id);
    const [viewers, owner] = await Promise.all([
      this.viewing(viewer, { id, now }),
      seesLeadOwner(viewer) ? this.state.leadOwner(conv.external_id) : null,
    ]);
    const people = await this.names.names([conv.assignee_id, owner, ...viewers].flatMap(idOf));
    return {
      conversation_id: conv.id,
      status: conv.status,
      ...ownerFor(viewer, personOf(conv.assignee_id, people)),
      snoozed_until: conv.snoozed_until,
      viewers: viewers.flatMap((v) => personOf(v, people) ?? []),
      lead_owner: personOf(owner, people),
    };
  }

  /** Who else has the chat open: those at work on the client, so a teacher learns of nobody. */
  private async viewing(viewer: CrmViewer, { id, now }: { id: string; now: Date }) {
    if (viewer.masked) return [];
    const since = new Date(now.getTime() - PRESENCE_RECENT_MS).toISOString();
    return this.state.viewers({ id, since, except: viewer.id });
  }
}

const idOf = (id: string | null): string[] => (id === null ? [] : [id]);
