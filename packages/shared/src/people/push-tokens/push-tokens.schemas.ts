import { z } from 'zod';

/** What expo-notifications getExpoPushTokenAsync returns: «ExponentPushToken[xxxxxxxx]». */
export const pushTokenSchema = z
  .string()
  .regex(/^Expo(nent)?PushToken\[[\w-]+\]$/, { message: 'invalid_push_token' });

/** The key PUT /me/push-tokens handed this device last time (claimDevice): base64url, 32 bytes. */
export const deviceKeySchema = z.string().regex(/^[\w-]{43}$/, { message: 'invalid_device_key' });

/**
 * getDevicePushTokenAsync's FCM / APNs token, the one the Expo token stands for: the API keeps only
 * its sha256, to tell a new device behind the same Expo token (migration 20261221000200).
 */
export const devicePushTokenSchema = z.string().min(1).max(4096);

export const pushTokenBodySchema = z.object({
  token: pushTokenSchema,
  deviceKey: deviceKeySchema.optional(),
  devicePushToken: devicePushTokenSchema.optional(),
  /** The phone created the lesson_ring channel (docs/76 §5): only then may a ring name it. */
  ringChannel: z.boolean().optional(),
  /** The app has the lesson call module (docs/79 §3): only then may a call push be data-only. */
  callScreen: z.boolean().optional(),
  /** Android 14+ granted full-screen intents: the call shows over the lock screen. */
  fullScreenOk: z.boolean().optional(),
});
export type PushTokenBody = z.infer<typeof pushTokenBodySchema>;

export const pushTokenAnswerSchema = z.object({ deviceKey: deviceKeySchema });
export type PushTokenAnswer = z.infer<typeof pushTokenAnswerSchema>;
