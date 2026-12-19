import { crmInboxErrorSchema, type CrmInboxError, type CrmInboxPerson } from '@ab/shared';
import { z } from 'zod';
import { apiErrorCode } from '../../../../../core/http';
import { crmListTabSchema, type CrmListTab } from '../crm-inbox-view';
import type { CrmInboxWords } from './crm-inbox-words.types';

type Words = CrmInboxWords;

/** Each tab's name; today's list is a sales person's whole list, named «all». */
export const crmTabWords = (tabs: Words['tabs']): Readonly<Record<CrmListTab, string>> =>
  z.record(crmListTabSchema, z.string()).readonly().decode({
    today: tabs.all,
    all: tabs.all,
    unassigned: tabs.unassigned,
    mine: tabs.mine,
    students: tabs.students,
  });

/** Who owns the chat: me, a named colleague, or nobody. */
export function crmAssignedText(
  words: Words,
  assignee: CrmInboxPerson | null,
  me: string | null,
): string {
  if (assignee === null) return words.tabs.unassigned;
  const { assignedTo, assignedToMe } = words.actions;
  return assignee.id === me ? assignedToMe : assignedTo.replace('{name}', assignee.name);
}

type Refusal = (words: Words, winner: CrmInboxPerson | null) => string;

const BY_CODE: Readonly<Record<CrmInboxError, Refusal>> = {
  conversation_already_assigned: ({ screen }, winner) =>
    winner ? screen.claimTaken.replace('{name}', winner.name) : screen.claimTakenSomeone,
  status_change_refused: ({ screen }) => screen.statusRefused,
};

/** A refused write in words; a lost claim names who won it (read again after the 409). */
export function crmWriteErrorText(
  words: Words,
  error: unknown,
  winner: CrmInboxPerson | null,
): string {
  const code = crmInboxErrorSchema.safeParse(apiErrorCode(error)).data;
  return code ? BY_CODE[code](words, winner) : words.screen.writeFailed;
}
