import { z } from 'zod';
import { joinRoleSchema } from '../room-state';

/**
 * What a room page traces so a failed join can be proven afterwards (R-NFR-07). A device event's
 * reason is the browser's error name alone: `_failed` never opened, `_lost` stopped by itself.
 */
export const ROOM_EVENT_NAMES = [
  'audio_blocked',
  'audio_unblocked',
  'connect_failed',
  'connect_timeout',
  'auto_retry',
  'wake_lock_refused',
  'page_hidden',
  'camera_failed',
  'microphone_failed',
  'camera_lost',
  'microphone_lost',
] as const;
export const roomEventNameSchema = z.enum(ROOM_EVENT_NAMES);
export type RoomEventName = z.infer<typeof roomEventNameSchema>;

/** The browser a room page runs in: a chat app's own in-app browser first, then the usual ones. */
export const UA_FAMILIES = [
  'whatsapp',
  'facebook',
  'instagram',
  'webview',
  'edge',
  'firefox',
  'chrome',
  'safari',
  'other',
] as const;
export const uaFamilySchema = z.enum(UA_FAMILIES);
export type UaFamily = z.infer<typeof uaFamilySchema>;

/** Ids and short codes only, so nothing typed by a person reaches the log. */
const code = (max: number) =>
  z
    .string()
    .max(max)
    .regex(/^[A-Za-z0-9_:.-]+$/);

export const roomEventReportSchema = z.strictObject({
  event: roomEventNameSchema,
  room: code(80),
  /** The LiveKit identity in the room token; null when the token could not be read. */
  identity: code(80).nullable(),
  role: joinRoleSchema,
  ua: uaFamilySchema,
  reason: code(40).optional(),
});
export type RoomEventReport = z.infer<typeof roomEventReportSchema>;
