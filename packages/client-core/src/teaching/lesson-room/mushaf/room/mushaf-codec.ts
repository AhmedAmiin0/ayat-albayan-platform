import {
  MUSHAF_MESSAGE_MAX_BYTES,
  MUSHAF_SYNC_MAX_BYTES,
  mushafMessage,
  type MushafMessage,
} from '@ab/shared/mushaf';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const limitOf = (msg: MushafMessage): number =>
  msg.t === 'sync' ? MUSHAF_SYNC_MAX_BYTES : MUSHAF_MESSAGE_MAX_BYTES;

const fits = (msg: MushafMessage, bytes: Uint8Array): boolean => bytes.length <= limitOf(msg);

/** A message as bytes, or null when it is over its budget (nothing over it is ever sent). */
export function encodeMushaf(msg: MushafMessage): Uint8Array | null {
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
export function decodeMushaf(bytes: Uint8Array): MushafMessage | null {
  if (bytes.length > MUSHAF_SYNC_MAX_BYTES) return null;
  const parsed = mushafMessage.safeParse(parse(decoder.decode(bytes)));
  return parsed.success && fits(parsed.data, bytes) ? parsed.data : null;
}
