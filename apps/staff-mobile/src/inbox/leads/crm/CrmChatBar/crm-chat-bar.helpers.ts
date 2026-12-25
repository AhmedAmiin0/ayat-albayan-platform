import type { ConversationStatus } from '@ab/catalog';
import { isCrmChatFree } from '@ab/client-core';
import { nextStatus, type CrmInboxPerson, type CrmInboxState } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { z } from 'zod';
import type { CrmChat, CrmViewer } from '@/inbox/leads/crm/crm.types';
import { holderText, statusChip } from '@/inbox/leads/crm/crm-words';
import type { CrmMay } from './CrmChatBar.types';
import { barActionSchema, type BarAction } from './crm-chat-bar.schemas';

const S = t.crm.inbox.screen;
const A = t.crm.inbox.actions;

export const ACTION_WORDS = z.record(barActionSchema, z.string()).readonly().decode({
  claim: A.claim,
  assign: A.assignTitle,
  snooze: A.snooze,
  close: A.close,
  reopen: A.reopen,
});

/** The one write the bar shows itself, first that applies: take the chat, else reopen it. */
const PRIMARY: readonly BarAction[] = ['claim', 'reopen'];
/** The rest, in the actions sheet; the primary one is never listed twice. */
const IN_SHEET: readonly BarAction[] = ['assign', 'snooze', 'close', 'reopen'];

export const primaryOf = (may: CrmMay): BarAction | null => PRIMARY.find((k) => may[k]) ?? null;

export function sheetActionsOf(may: CrmMay): BarAction[] {
  const primary = primaryOf(may);
  return IN_SHEET.filter((k) => may[k] && k !== primary);
}
const ACTIVE: ReadonlySet<ConversationStatus> = new Set(['open', 'pending']);

/** Who else is viewing the chat now: everyone else who has it open. */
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
function actionsOf({ state, viewer, preview }: ActionsInput): CrmMay {
  const may = (key: Parameters<CrmViewer['can']>[0]) => !preview && viewer.can(key);
  const active = ACTIVE.has(state.status);
  return {
    claim: may('inbox.claim') && isCrmChatFree(state),
    assign: may('inbox.assign'),
    close: may('inbox.close') && nextStatus(state.status, { kind: 'close' }).ok,
    snooze: may('inbox.close') && active,
    reopen: may('inbox.close') && !active,
  };
}

/** A teacher, or the admin previewing as one: no number, no owner. */
export const asTeacher = (chat: CrmChat): boolean =>
  chat.viewer.role === 'teacher' || chat.as === 'teacher';

/** The one person who is both the assignee and the lead's owner, if so; never for a teacher. */
function sharedOwner(state: CrmInboxState, chat: CrmChat): CrmInboxPerson | null {
  const { assignee, lead_owner: owner } = state;
  return assignee !== null && assignee.id === owner?.id && !asTeacher(chat) ? assignee : null;
}

const assignedLine = (state: CrmInboxState, chat: CrmChat): string | null =>
  state.held === true || !asTeacher(chat) ? holderText(state, chat.viewer.id) : null;

/**
 * Who has the chat, in one line: the assignee and the lead's owner, or one phrase when they are
 * the same person. A teacher reads the lead's owner, and that a colleague has the chat.
 */
function ownerLineOf(state: CrmInboxState, chat: CrmChat): string | null {
  const shared = sharedOwner(state, chat);
  if (shared !== null) return A.assignedOwner.replace('{name}', shared.name);
  const lines = [assignedLine(state, chat), leadOwnerLine(state.lead_owner)];
  const parts = lines.filter((p) => p !== null);
  return parts.length === 0 ? null : parts.join(' · ');
}

/** What the bar shows of a loaded state; null while there is none. */
export function barOf(state: CrmInboxState | undefined, chat: CrmChat) {
  if (!state) return null;
  const me = chat.viewer.id;
  const preview = chat.as !== undefined;
  return {
    state,
    status: statusChip(state.status),
    owner: ownerLineOf(state, chat),
    viewing: viewingLine(state.viewers, me),
    actions: actionsOf({ state, viewer: chat.viewer, preview }),
  };
}
