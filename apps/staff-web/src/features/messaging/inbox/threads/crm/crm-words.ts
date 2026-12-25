import { conversationStatusSchema } from '@ab/catalog';
import { crmHolderText, crmWriteErrorText, oldestMinutes, type CrmHolder } from '@ab/client-core';
import type { CrmInboxPerson, CrmInboxTeam } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

/** Who has the chat: me, a colleague (named, or not to a teacher), or nobody. */
export const holderText = (chat: CrmHolder, me: string | null): string =>
  crmHolderText(t.crm.inbox, chat, me);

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
