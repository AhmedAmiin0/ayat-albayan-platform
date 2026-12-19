import { conversationStatusSchema } from '@ab/catalog';
import { crmAssignedText, crmWriteErrorText, oldestMinutes } from '@ab/client-core';
import type { CrmInboxPerson, CrmInboxTeam } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

/** Who owns the chat: me, a named colleague, or nobody. */
export const assignedText = (assignee: CrmInboxPerson | null, me: string | null): string =>
  crmAssignedText(t.crm.inbox, assignee, me);

/** A refused write in words; a lost claim names who won it (read again after the 409). */
export const writeErrorText = (error: unknown, winner: CrmInboxPerson | null): string =>
  crmWriteErrorText(t.crm.inbox, error, winner);

/** The oldest unanswered wait in whole minutes, by the server's clock; none when no wait. */
export function oldestText(team: CrmInboxTeam | undefined): string | null {
  const minutes = team ? oldestMinutes(team) : null;
  if (minutes === null) return null;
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
