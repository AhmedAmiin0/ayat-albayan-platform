import {
  SHARE_REQUEST_MAX_BYTES,
  shareRequestMessage,
  type ShareRequestMessage,
} from './share-request.schemas';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const decodeJson: (text: string) => unknown = JSON.parse;

function parse(text: string): unknown {
  try {
    return decodeJson(text);
  } catch {
    return null;
  }
}

export const encodeAsk = (msg: ShareRequestMessage): Uint8Array =>
  encoder.encode(JSON.stringify(msg));

/** Malformed, unknown or oversized bytes become null, never a throw. */
export function decodeAsk(bytes: Uint8Array): ShareRequestMessage | null {
  if (bytes.length > SHARE_REQUEST_MAX_BYTES) return null;
  const parsed = shareRequestMessage.safeParse(parse(decoder.decode(bytes)));
  return parsed.success ? parsed.data : null;
}
