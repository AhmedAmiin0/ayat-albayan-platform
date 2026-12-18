import { z } from 'zod';

/** The LiveKit data topic of the watch-together video (reliable), beside `mushaf` and `board`. */
export const VIDEO_TOPIC = 'video';

/** A live message stays this small (docs/78 Part 2); only `open` and `sync` carry a link. */
export const VIDEO_MESSAGE_MAX_BYTES = 200;
export const VIDEO_OPEN_MAX_BYTES = 800;

export const VIDEO_URL_MAX_CHARS = 500;
export const VIDEO_POSITION_MAX = 86_400;

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

// Printable ASCII only, no quotes, brackets, backslash or credentials: the link reaches a
// <video> src and a native player as is, and its JSON length is its byte length.
const HTTPS_LINK = /^https:\/\/[^\s/?#@"'<>\\]+(?:[/?#][\x21-\x7e]*)?$/;
const UNSAFE = /["'<>\\]/;

const isTenth = (v: number): boolean => Math.abs(Math.round(v * 10) - v * 10) < 1e-6;

/** Seconds into the video, to a tenth of a second. */
export const videoPosition = z.number().min(0).max(VIDEO_POSITION_MAX).refine(isTenth);

export const videoSource = z.discriminatedUnion('k', [
  z.strictObject({ k: z.literal('yt'), id: z.string().regex(YOUTUBE_ID) }),
  z.strictObject({
    k: z.literal('url'),
    u: z
      .string()
      .max(VIDEO_URL_MAX_CHARS)
      .regex(HTTPS_LINK)
      .refine((u) => !UNSAFE.test(u)),
  }),
]);
export type VideoSource = z.infer<typeof videoSource>;

const pos = videoPosition;

/**
 * Who may send what is decided by the receiver from the sender's LiveKit identity and token role
 * (video-permissions in client-core), never from a field in the message.
 */
export const videoMessage = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('open'), s: videoSource, pos }),
  z.strictObject({ t: z.literal('play'), pos }),
  z.strictObject({ t: z.literal('pause'), pos }),
  z.strictObject({ t: z.literal('seek'), pos }),
  z.strictObject({ t: z.literal('stop') }),
  z.strictObject({ t: z.literal('tick'), pos, on: z.boolean() }),
  z.strictObject({ t: z.literal('perm'), student: z.boolean() }),
  z.strictObject({ t: z.literal('sync-request') }),
  z.strictObject({
    t: z.literal('sync'),
    s: videoSource.nullable(),
    pos,
    on: z.boolean(),
    st: z.boolean(),
  }),
]);
export type VideoMessage = z.infer<typeof videoMessage>;
export type VideoMessageType = VideoMessage['t'];
export type VideoMessageOf<T extends VideoMessageType> = Extract<VideoMessage, { t: T }>;

/** A player's position as the wire carries it: a tenth of a second, inside the allowed range. */
export function roundPosition(seconds: number): number {
  const finite = Number.isFinite(seconds) ? seconds : 0;
  return Math.min(VIDEO_POSITION_MAX, Math.max(0, Math.round(finite * 10) / 10));
}
