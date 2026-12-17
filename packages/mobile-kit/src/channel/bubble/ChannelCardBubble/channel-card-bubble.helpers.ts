import { channelCardToneSchema } from '@ab/client-core';
import { z } from 'zod';
import { shape, space } from '../../../theme';

const TONE_KEYS = ['lapisWash', 'lapis', 'okSoft', 'ok', 'badSoft', 'bad', 'sunk', 'ink2'] as const;
const toneKey = z.enum(TONE_KEYS);

/** Each tone's badge as palette keys, so dark mode follows. */
export const CARD_TONES = z
  .record(channelCardToneSchema, z.object({ bg: toneKey, ink: toneKey }))
  .readonly()
  .decode({
    brand: { bg: 'lapisWash', ink: 'lapis' },
    success: { bg: 'okSoft', ink: 'ok' },
    danger: { bg: 'badSoft', ink: 'bad' },
    neutral: { bg: 'sunk', ink: 'ink2' },
  });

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
} as const;
