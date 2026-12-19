import { anyPushKindSchema } from '@ab/catalog';
import { z } from 'zod';

/** = packages/mobile-kit ring-channel.ts: the short ring channel the phones create. */
const RING_CHANNEL = 'lesson_ring';

/**
 * The loud kinds (docs/76 §5, §9). The attend pair carry the attend and decline buttons; a ring
 * goes out at high priority so a sleeping phone wakes for it. The ring from inside the lesson has
 * no buttons (its call screen answers it) and a 30 s ttl: Expo drops it once the call is over.
 */
const LOUD = z
  .partialRecord(
    anyPushKindSchema,
    z.object({
      ring: z.boolean(),
      category: z.literal('lesson_attend').nullable(),
      ttl: z.number().int().positive().nullable(),
    }),
  )
  .readonly()
  .decode({
    lesson_attend_ask: { ring: false, category: 'lesson_attend', ttl: null },
    lesson_attend_ring: { ring: true, category: 'lesson_attend', ttl: null },
    lesson_ring_call: { ring: true, category: null, ttl: 30 },
  });

/** Every other kind: the plain message. */
const QUIET = { ring: false, category: null, ttl: null } as const;

const loudOf = (kind: string | undefined) => {
  const parsed = anyPushKindSchema.safeParse(kind);
  return parsed.success ? LOUD[parsed.data] : undefined;
};

/** Expo drops a push naming a channel the phone lacks: the ring channel only where reported. */
const ringFields = (ring: boolean, onRingPhone: boolean) => ({
  ...(ring ? { priority: 'high' as const } : {}),
  ...(ring && onRingPhone ? { channelId: RING_CHANNEL } : {}),
});

/** The Expo fields a kind adds to its message on one phone; none for a quiet kind. */
export function loudFields(kind: string | undefined, onRingPhone: boolean) {
  const loud = loudOf(kind) ?? QUIET;
  return {
    ...(loud.category === null ? {} : { categoryId: loud.category }),
    ...ringFields(loud.ring, onRingPhone),
    ...(loud.ttl === null ? {} : { ttl: loud.ttl }),
  };
}
