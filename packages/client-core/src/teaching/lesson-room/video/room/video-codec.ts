import {
  VIDEO_MESSAGE_MAX_BYTES,
  VIDEO_OPEN_MAX_BYTES,
  videoMessage,
  type VideoMessage,
} from '@ab/shared/video';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const CARRIES_LINK: ReadonlySet<VideoMessage['t']> = new Set<VideoMessage['t']>(['open', 'sync']);

const limitOf = (msg: VideoMessage): number =>
  CARRIES_LINK.has(msg.t) ? VIDEO_OPEN_MAX_BYTES : VIDEO_MESSAGE_MAX_BYTES;

const fits = (msg: VideoMessage, bytes: Uint8Array): boolean => bytes.length <= limitOf(msg);

/** A message as bytes, or null when it is over its budget (nothing over it is ever sent). */
export function encodeVideo(msg: VideoMessage): Uint8Array | null {
  const bytes = encoder.encode(JSON.stringify(msg));
  return fits(msg, bytes) ? bytes : null;
}

// Typed `unknown` rather than `any`: the value goes straight into the zod contract.
const decodeJson: (text: string) => unknown = JSON.parse;

function parse(text: string): unknown {
  try {
    return decodeJson(text);
  } catch {
    return null;
  }
}

/** Bytes from the channel → a message, or null for anything malformed or oversized. */
export function decodeVideo(bytes: Uint8Array): VideoMessage | null {
  if (bytes.length > VIDEO_OPEN_MAX_BYTES) return null;
  const parsed = videoMessage.safeParse(parse(decoder.decode(bytes)));
  return parsed.success && fits(parsed.data, bytes) ? parsed.data : null;
}
