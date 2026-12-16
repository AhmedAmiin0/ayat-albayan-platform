import type { ChannelCardTone } from '@ab/client-core';
import { shape, space, type Palette } from '../../../theme';

/** Each tone's badge as palette keys, so dark mode follows. */
export const CARD_TONES: Readonly<
  Record<ChannelCardTone, { bg: keyof Palette; ink: keyof Palette }>
> = {
  brand: { bg: 'lapisWash', ink: 'lapis' },
  success: { bg: 'okSoft', ink: 'ok' },
  danger: { bg: 'badSoft', ink: 'bad' },
  neutral: { bg: 'sunk', ink: 'ink2' },
};

/** The badge is 36pt: the glyph's 22 with 7 of air each side. */
const BADGE = space[5] + space[3];

export const CARD_STYLE = {
  shell: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    gap: space[2],
    padding: space[3],
    borderRadius: shape.radius.lg,
    borderWidth: 1,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: { flex: 1, gap: space[1] },
  actions: { flexDirection: 'row', gap: space[2] },
  action: { flex: 1 },
} as const;
