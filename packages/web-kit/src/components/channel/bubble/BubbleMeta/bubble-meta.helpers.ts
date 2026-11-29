import type { ChannelTicks } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Tick } from './BubbleMeta.types';

export const c = t.studentChannel;

export const TICKS: Readonly<Record<ChannelTicks, Tick>> = {
  queued: { glyph: 'clock', tone: 'text-tick', label: c.pending },
  sent: { glyph: 'check', tone: 'text-tick', label: c.sent },
  read: { glyph: 'checks', tone: 'text-read', label: c.readByAll },
};
