import { z } from 'zod';

/** A card's glyph: each kit maps it to its own icon set. */
export const CHANNEL_CARD_ICONS = [
  'calendar',
  'check',
  'cross',
  'play',
  'stop',
  'file',
  'link',
  'voice',
  'video',
] as const;
export const channelCardIconSchema = z.enum(CHANNEL_CARD_ICONS);
export type ChannelCardIcon = z.infer<typeof channelCardIconSchema>;

/** A card's tone: each kit maps it to its own tokens. */
export const CHANNEL_CARD_TONES = ['brand', 'success', 'danger', 'neutral'] as const;
export const channelCardToneSchema = z.enum(CHANNEL_CARD_TONES);
export type ChannelCardTone = z.infer<typeof channelCardToneSchema>;
