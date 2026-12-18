import { conversationStatusSchema } from '@ab/catalog';
import { apiErrorCode } from '@ab/client-core';
import {
  crmInboxErrorSchema,
  type CrmInboxError,
  type CrmInboxPerson,
  type CrmInboxTeam,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';
import { snoozePresetSchema, type SnoozePreset } from './crm.schemas';

const A = t.crm.inbox.actions;
const S = t.crm.inbox.screen;
const HOUR = 3_600_000;

const SNOOZE_MS = z
  .record(snoozePresetSchema, z.number())
  .readonly()
  .decode({ hour: HOUR, threeHours: 3 * HOUR, day: 24 * HOUR, week: 7 * 24 * HOUR });

/** A snooze's end counted from the server's «now» (the list page's server_now). */
export const snoozeEnd = (serverNow: string, preset: SnoozePreset): string =>
  new Date(Date.parse(serverNow) + SNOOZE_MS[preset]).toISOString();

/** Who owns the chat: me, a named colleague, or nobody. */
export function assignedText(assignee: CrmInboxPerson | null, me: string | null): string {
  if (assignee === null) return t.crm.inbox.tabs.unassigned;
  return assignee.id === me ? A.assignedToMe : A.assignedTo.replace('{name}', assignee.name);
}

const claimTaken = (winner: CrmInboxPerson | null): string =>
  winner ? S.claimTaken.replace('{name}', winner.name) : S.claimTakenSomeone;

const BY_CODE: Readonly<Record<CrmInboxError, (winner: CrmInboxPerson | null) => string>> = {
  conversation_already_assigned: claimTaken,
  status_change_refused: () => S.statusRefused,
};

/** A refused write in words; a lost claim names who won it (read again after the 409). */
export function writeErrorText(error: unknown, winner: CrmInboxPerson | null): string {
  const code = crmInboxErrorSchema.safeParse(apiErrorCode(error)).data;
  return code ? BY_CODE[code](winner) : S.writeFailed;
}

/** The oldest unanswered wait in whole minutes, by the server's clock; none when no wait. */
export function oldestText(team: CrmInboxTeam | undefined): string | null {
  const oldest = team?.oldest_unanswered_at ?? null;
  if (!team || oldest === null) return null;
  const waited = Date.parse(team.server_now) - Date.parse(oldest);
  const minutes = Math.max(0, Math.floor(waited / 60_000));
  return t.crm.inbox.team.oldestUnanswered.replace('{minutes}', String(minutes));
}

/** Each status keeps its own tone; the word always shows, so colour is never alone. */
export const STATUS_TONE = z.record(conversationStatusSchema, z.string()).readonly().decode({
  open: 'bg-ok-soft text-ok',
  pending: 'bg-act-soft text-act',
  snoozed: 'bg-sunk text-ink-2',
  closed: 'bg-sunk text-ink-3',
});

export const CHIP = 'inline-flex h-6 items-center rounded-full px-2 text-2xs font-medium';
