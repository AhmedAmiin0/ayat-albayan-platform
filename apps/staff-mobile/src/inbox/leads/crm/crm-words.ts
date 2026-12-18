import { conversationStatusSchema, type ConversationStatus } from '@ab/catalog';
import {
  apiErrorCode,
  channelChoiceSchema,
  crmListTabSchema,
  snoozePresetSchema,
  type ChannelChoice,
} from '@ab/client-core';
import { crmInboxErrorSchema, type CrmInboxError, type CrmInboxPerson } from '@ab/shared';
import { t, type FilterPill } from '@ab/mobile-kit';
import { z } from 'zod';

const A = t.crm.inbox.actions;
const S = t.crm.inbox.screen;
const T = t.crm.inbox.tabs;
const C = t.crm.inbox.channel;

/** «today» is today's list: for sales it is their whole list, named as «all». */
export const TAB_WORDS = z.record(crmListTabSchema, z.string()).readonly().decode({
  today: T.all,
  all: T.all,
  unassigned: T.unassigned,
  mine: T.mine,
  students: T.students,
});

export const SNOOZE_WORDS = z.record(snoozePresetSchema, z.string()).readonly().decode(S.snooze);

const statusLook = z.object({
  tone: z.enum(['ok', 'act', 'bad', 'neutral']),
  glyph: z.enum(['fill', 'half', 'hollow', 'struck']),
});

/** Each status keeps its own tone and shape; the word always shows, so colour is never alone. */
const STATUS_LOOK = z
  .record(conversationStatusSchema, statusLook)
  .readonly()
  .decode({
    open: { tone: 'ok', glyph: 'fill' },
    pending: { tone: 'act', glyph: 'half' },
    snoozed: { tone: 'neutral', glyph: 'hollow' },
    closed: { tone: 'neutral', glyph: 'struck' },
  });

export const statusChip = (status: ConversationStatus) => ({
  ...STATUS_LOOK[status],
  label: t.crm.inbox.status[status],
});

/** Only WhatsApp is connected in this phase; the other channels show locked as not connected. */
const LOCKED: ReadonlySet<ChannelChoice> = new Set(['instagram', 'messenger']);

const channelPill = (value: ChannelChoice): FilterPill<ChannelChoice> =>
  LOCKED.has(value)
    ? { value, label: `${C[value]} · ${C.offline}`, disabled: true }
    : { value, label: C[value] };

export const CHANNEL_PILLS = channelChoiceSchema.options.map(channelPill);

/** Assigned to me, assigned to someone by name, or unassigned. */
export function assignedText(assignee: CrmInboxPerson | null, me: string | null): string {
  if (assignee === null) return T.unassigned;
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
