import { z } from 'zod';

/** The snooze lengths offered: a chosen preset, never a typed time. */
export const SNOOZE_PRESETS = ['hour', 'threeHours', 'day', 'week'] as const;
export const snoozePresetSchema = z.enum(SNOOZE_PRESETS);
export type SnoozePreset = z.infer<typeof snoozePresetSchema>;

/** The list's tabs; «today» is today's list, the default view of sales without inbox.read_all. */
export const CRM_LIST_TABS = ['today', 'all', 'unassigned', 'mine', 'students'] as const;
export const crmListTabSchema = z.enum(CRM_LIST_TABS);
export type CrmListTab = z.infer<typeof crmListTabSchema>;

/** The list's channel filter: every channel, or one. */
export const CHANNEL_CHOICES = ['all', 'whatsapp', 'instagram', 'messenger'] as const;
export const channelChoiceSchema = z.enum(CHANNEL_CHOICES);
export type ChannelChoice = z.infer<typeof channelChoiceSchema>;

/** The composer's two tabs in a gated chat: a reply to the contact, or a note for the team. */
export const CRM_WRITE_MODES = ['reply', 'note'] as const;
export const crmWriteModeSchema = z.enum(CRM_WRITE_MODES);
export type CrmWriteMode = z.infer<typeof crmWriteModeSchema>;
