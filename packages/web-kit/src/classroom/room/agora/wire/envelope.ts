import { joinBytes } from './join-bytes';
import type { WireLetter } from './wire.types';

const NAME_MAX = 255;
const encoder = new TextEncoder();

/** A length byte, then the text. */
function name(text: string): Uint8Array {
  const bytes = encoder.encode(text);
  if (bytes.length > NAME_MAX) throw new Error('name_too_long');
  return Uint8Array.of(bytes.length, ...bytes);
}

/** The topic, how many addressees, each of them, then the payload. */
export function writeEnvelope({ topic, to, payload }: WireLetter): Uint8Array {
  return joinBytes([name(topic), Uint8Array.of(to.length), ...to.map(name), payload]);
}

/** Reads forward and throws past the end, which readEnvelope answers with null. */
function reader(bytes: Uint8Array) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let at = 0;
  const take = (length: number): Uint8Array => {
    if (at + length > bytes.length) throw new RangeError('cut_short');
    at += length;
    return bytes.subarray(at - length, at);
  };
  const byte = (): number => take(1).reduce((_none, value) => value, 0);
  return { byte, text: () => decoder.decode(take(byte())), rest: () => bytes.slice(at) };
}

/** Null when the bytes were not written by writeEnvelope. */
export function readEnvelope(body: Uint8Array): WireLetter | null {
  const read = reader(body);
  try {
    const topic = read.text();
    const to = Array.from({ length: read.byte() }, read.text);
    return topic === '' ? null : { topic, to, payload: read.rest() };
  } catch {
    return null;
  }
}
