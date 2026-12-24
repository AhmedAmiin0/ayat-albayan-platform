import { snoozeEnd, type SnoozePreset } from '@ab/client-core';
import type { Permission } from '@ab/catalog';
import {
  nextStatus,
  type CrmInboxState,
  type CrmInboxStatusChange,
  type CrmInboxTeam,
} from '@ab/shared';
import { t, type Clock } from '@ab/web-kit';
import { fullTime } from '@/features/messaging/inbox/format';
import type { CrmChat, CrmViewer } from '@/features/messaging/inbox/threads/crm/crm-inbox.types';
import {
  assignedText,
  STATUS_TONE,
  writeErrorText,
} from '@/features/messaging/inbox/threads/crm/crm-words';

const A = t.crm.inbox.actions;

/** Which status changes the state machine allows now (the API's own rules). */
function statusMoves(status: CrmInboxState['status'], serverNow: string | null) {
  const until = serverNow ? snoozeEnd(serverNow, 'hour') : '';
  return {
    close: nextStatus(status, { kind: 'close' }).ok,
    reopen: nextStatus(status, { kind: 'reopen' }).ok,
    snooze: nextStatus(status, { kind: 'snooze', until, server_now: serverNow ?? '' }).ok,
  };
}

/** The status word; a snoozed chat says until when, in the viewer's zone. */
function statusText(state: CrmInboxState, clock: Clock): string {
  if (state.snoozed_until === null) return t.crm.inbox.status[state.status];
  return t.crm.inbox.screen.snoozedUntil.replace('{time}', fullTime(state.snoozed_until, clock));
}

const viewingLines = (state: CrmInboxState, me: string | null): string[] =>
  state.viewers
    .filter((p) => p.id !== me)
    .map((p) => t.crm.inbox.viewing.replace('{name}', p.name));

/**
 * The bar's words: status and its tone, the owner, and who else is viewing. A teacher reads no
 * owner of a chat a colleague holds: «unassigned» would be wrong.
 */
export const barWords = (state: CrmInboxState, ctx: { me: string | null; clock: Clock }) => ({
  tone: STATUS_TONE[state.status],
  status: statusText(state, ctx.clock),
  assigned: state.held ? null : assignedText(state.assignee, ctx.me),
  viewing: viewingLines(state, ctx.me),
  assigneeId: state.assignee?.id ?? null,
});

interface RightsInput {
  state: CrmInboxState;
  can: (key: Permission) => boolean;
  serverNow: string | null;
}

/** The writes this person may make now; a preview makes none (the caller asks only outside it). */
export function barRights({ state, can, serverNow }: RightsInput) {
  const moves = statusMoves(state.status, serverNow);
  const closer = can('inbox.close');
  const actions = (['close', 'reopen'] as const)
    .filter((kind) => closer && moves[kind])
    .map((kind) => ({ kind, label: A[kind] }));
  return {
    canClaim: can('inbox.claim') && state.assignee === null && state.held !== true,
    canAssign: can('inbox.assign'),
    canSnooze: closer && moves.snooze,
    actions,
  };
}

export const NO_RIGHTS: ReturnType<typeof barRights> = {
  canClaim: false,
  canAssign: false,
  canSnooze: false,
  actions: [],
};

/** Writes only in a gated chat, never in preview. */
export const isWritable = (chat: CrmChat): boolean => chat.id !== null && chat.as === undefined;

interface ViewInput {
  state: CrmInboxState | undefined;
  writable: boolean;
  viewer: CrmViewer;
  clock: Clock;
  serverNow: string | null;
}

/** Nothing until the chat's state has answered; then its words and this person's writes. */
export function barView({ state, writable, viewer, clock, serverNow }: ViewInput) {
  if (!state) return { words: null, ...NO_RIGHTS };
  const rights = writable ? barRights({ state, can: viewer.can, serverNow }) : NO_RIGHTS;
  return { words: barWords(state, { me: viewer.id, clock }), ...rights };
}

export const peopleOf = (team: CrmInboxTeam | undefined) => team?.people ?? [];

/** A refused write in words, naming who has the chat now after its read again. */
export const barError = (failure: unknown, state: CrmInboxState | undefined): string | null =>
  failure ? writeErrorText(failure, state?.assignee ?? null) : null;

export const snoozeChange = (
  serverNow: string | null,
  preset: SnoozePreset,
): CrmInboxStatusChange => ({ action: 'snooze', until: snoozeEnd(serverNow ?? '', preset) });
