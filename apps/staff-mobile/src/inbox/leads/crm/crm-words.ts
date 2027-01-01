import { conversationStatusSchema, type ConversationStatus } from '@ab/catalog';
import {
  channelChoiceSchema,
  crmAssignedText,
  crmHolderText,
  crmTabWords,
  crmWriteErrorText,
  snoozePresetSchema,
  type ChannelChoice,
  type CrmHolder,
} from '@ab/client-core';
import type { CrmInboxPerson } from '@ab/shared';
import { t, type FilterPill } from '@ab/mobile-kit';
import { z } from 'zod';

const S = t.crm.inbox.screen;
const T = t.crm.inbox.tabs;
const C = t.crm.inbox.channel;

/** Today's list is a sales person's whole list, named as all. */
export const TAB_WORDS = crmTabWords(T);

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
export const assignedText = (assignee: CrmInboxPerson | null, me: string | null): string =>
  crmAssignedText(t.crm.inbox, assignee, me);

/** The same for an open chat, where a colleague may have it whom a teacher is not told. */
export const holderText = (chat: CrmHolder, me: string | null): string =>
  crmHolderText(t.crm.inbox, chat, me);

/** A refused write in words; a lost claim names who won it (read again after the 409). */
export const writeErrorText = (error: unknown, winner: CrmInboxPerson | null): string =>
  crmWriteErrorText(t.crm.inbox, error, winner);
