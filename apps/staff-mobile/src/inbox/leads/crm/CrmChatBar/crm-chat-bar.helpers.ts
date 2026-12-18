import type { ConversationStatus } from '@ab/catalog';
import type { CrmInboxPerson, CrmInboxState } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { CrmChat, CrmViewer } from '@/inbox/leads/crm/crm.types';
import { assignedText, statusChip } from '@/inbox/leads/crm/crm-words';

const S = t.crm.inbox.screen;
const ACTIVE: ReadonlySet<ConversationStatus> = new Set(['open', 'pending']);

/** «{name} يشاهد هذه المحادثة الآن» for everyone else who has it open. */
function viewingLine(viewers: readonly CrmInboxPerson[], me: string | null): string | null {
  const others = viewers.filter((v) => v.id !== me).map((v) => v.name);
  return others.length === 0
    ? null
    : t.crm.inbox.viewing.replace('{name}', others.join(t.common.listSeparator));
}

const leadOwnerLine = (owner: CrmInboxPerson | null): string | null =>
  owner === null ? null : S.leadOwner.replace('{name}', owner.name);

interface ActionsInput {
  state: CrmInboxState;
  viewer: CrmViewer;
  /** Preview as another role: read only. */
  preview: boolean;
}

/** Which writes this viewer may make on the chat now; none in a preview. */
function actionsOf({ state, viewer, preview }: ActionsInput) {
  const may = (key: Parameters<CrmViewer['can']>[0]) => !preview && viewer.can(key);
  const active = ACTIVE.has(state.status);
  return {
    claim: may('inbox.claim') && state.assignee === null,
    assign: may('inbox.assign'),
    close: may('inbox.close') && active,
    snooze: may('inbox.close') && active,
    reopen: may('inbox.close') && !active,
  };
}

/** A teacher, or the admin previewing as one: no number, no owner. */
export const asTeacher = (chat: CrmChat): boolean =>
  chat.viewer.role === 'teacher' || chat.as === 'teacher';

/** What the bar shows of a loaded state; null while there is none. */
export function barOf(state: CrmInboxState | undefined, chat: CrmChat) {
  if (!state) return null;
  const me = chat.viewer.id;
  const preview = chat.as !== undefined;
  return {
    state,
    status: statusChip(state.status),
    assigned: asTeacher(chat) ? null : assignedText(state.assignee, me),
    owner: leadOwnerLine(state.lead_owner),
    viewing: viewingLine(state.viewers, me),
    actions: actionsOf({ state, viewer: chat.viewer, preview }),
  };
}
