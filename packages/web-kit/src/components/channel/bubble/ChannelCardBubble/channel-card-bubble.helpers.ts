import type { ChannelCardIcon, ChannelCardTone } from '@ab/client-core';
import type { ChatGlyphName } from '@ab/web-kit/components/channel/bubble/ChatGlyph';

export const CARD_GLYPH: Readonly<Record<ChannelCardIcon, ChatGlyphName>> = {
  calendar: 'calendar',
  check: 'check',
  cross: 'cross',
  play: 'play',
  stop: 'stop',
  file: 'page',
  link: 'link',
  voice: 'mic',
  video: 'video',
};

export const CARD_TONE: Readonly<Record<ChannelCardTone, string>> = {
  brand: 'bg-lapis-wash text-lapis',
  success: 'bg-ok-soft text-ok',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-sunk text-ink-2',
};

export const CARD_SHELL =
  'mx-auto grid w-full max-w-sm gap-2 rounded-lg border border-rule bg-card p-3 text-sm';
export const CARD_BADGE = 'grid size-9 shrink-0 place-items-center rounded-full';
