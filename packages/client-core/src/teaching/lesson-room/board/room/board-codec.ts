import { boardMessage, type BoardMessage } from '@ab/shared/board';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const encodeBoard = (msg: BoardMessage): Uint8Array => encoder.encode(JSON.stringify(msg));

// Typed `unknown` rather than `any`: the value goes straight into the zod contract.
const decodeJson: (text: string) => unknown = JSON.parse;

function parse(bytes: Uint8Array): unknown {
  try {
    return decodeJson(decoder.decode(bytes));
  } catch {
    return null;
  }
}

/** Bytes from the data channel → a message, or null for anything malformed (never throws). */
export function decodeBoard(bytes: Uint8Array): BoardMessage | null {
  const parsed = boardMessage.safeParse(parse(bytes));
  return parsed.success ? parsed.data : null;
}
