import { anyPushKindSchema } from '@ab/catalog';
import { lessonCallPushDataSchema } from '@ab/schedule';
import { SETTING_DEFAULTS } from '@ab/settings';
import { z } from 'zod';
import type { ExpoMessage } from './expo-push';

/** = packages/mobile-kit ring-channel.ts: the short ring channel and the attend buttons. */
const RING_CHANNEL = 'lesson_ring';
const ATTEND_CATEGORY = 'lesson_attend';
/** A cancel that arrives after this is moot: the ring it stops has timed out by itself. */
const CANCEL_TTL_S = 60;

/**
 * Per kind: its buttons (docs/76 §5), whether it rings loud (docs/76 §5, docs/79 §3) and whether
 * it is urgent: FCM high priority, or Android holds it back while the phone sleeps (Doze). A chat
 * message (docs/31 §2) is urgent and does not ring.
 */
const KIND_FIELDS = z
  .partialRecord(
    anyPushKindSchema,
    z.object({ category: z.string().nullable(), ring: z.boolean(), urgent: z.boolean() }),
  )
  .readonly()
  .decode({
    lesson_attend_ask: { category: ATTEND_CATEGORY, ring: false, urgent: false },
    lesson_attend_ring: { category: ATTEND_CATEGORY, ring: true, urgent: true },
    lesson_call: { category: null, ring: true, urgent: true },
    channel_message: { category: null, ring: false, urgent: true },
  });

const fieldsOf = (kind: string | undefined) => {
  const parsed = anyPushKindSchema.safeParse(kind);
  return parsed.success ? KIND_FIELDS[parsed.data] : undefined;
};

/** Expo drops a push naming a channel the phone lacks: the ring channel only where reported. */
export function kindFields(kind: string | undefined, onRingPhone: boolean): Partial<ExpoMessage> {
  const fields = fieldsOf(kind);
  if (!fields) return {};
  const category = fields.category ? { categoryId: fields.category } : {};
  const urgent = fields.urgent ? { priority: 'high' as const } : {};
  const channel = fields.ring && onRingPhone ? { channelId: RING_CHANNEL } : {};
  return { ...category, ...urgent, ...channel };
}

/** Only a lesson call may go data-only, and only to a phone with the call screen. */
export const isCallData = (data: Record<string, string>): boolean => data.kind === 'lesson_call';

const ringTtl = lessonCallPushDataSchema.shape.ringSeconds.catch(
  SETTING_DEFAULTS.lesson_call_ring_seconds,
);

/**
 * The call screen draws the call itself (docs/79 §5): no title, body, sound or channel, so the
 * system shows nothing of its own; high priority wakes it in Doze, and a ring that could not be
 * delivered within its own ring time is dropped, never shown late.
 */
export const callMessage = (to: string, data: Record<string, string>): ExpoMessage => ({
  to,
  data,
  priority: 'high',
  ttl: ringTtl.parse(data.ringSeconds),
});

/** Stops the ringing on each phone (answer, decline, join, leave, end, timeout). */
export const cancelMessages = (tokens: readonly string[], ringId: string): ExpoMessage[] =>
  tokens.map((to) => ({
    to,
    data: { kind: 'lesson_call_cancel', ringId },
    priority: 'high',
    ttl: CANCEL_TTL_S,
  }));
