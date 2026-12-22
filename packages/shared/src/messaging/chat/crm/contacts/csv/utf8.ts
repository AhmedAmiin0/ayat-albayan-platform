import { fromCodePoints } from './code-points';

// A strict UTF-8 reader (RFC 3629): no overlong forms, no surrogates, nothing above U+10FFFF.
// Written by hand because the phones' engine has no fatal TextDecoder.

/** [first lead byte, last lead byte, sequence length, payload mask, smallest code point]. */
const LEADS: readonly (readonly [number, number, number, number, number])[] = [
  [0x00, 0x7f, 1, 0x7f, 0x0],
  [0xc2, 0xdf, 2, 0x1f, 0x80],
  [0xe0, 0xef, 3, 0x0f, 0x800],
  [0xf0, 0xf4, 4, 0x07, 0x10000],
];

const isContinuation = (byte: number): boolean => (byte & 0xc0) === 0x80;

const isScalar = (point: number, min: number): boolean =>
  point >= min && point <= 0x10ffff && (point < 0xd800 || point > 0xdfff);

type Form = (typeof LEADS)[number];

/** The bits of the lead byte and its continuation bytes; -1, no code point, when one is missing. */
function payload(bytes: Uint8Array, at: number, form: Form): number {
  const [, , size, mask] = form;
  let point = (bytes[at] ?? 0) & mask;
  for (let i = 1; i < size; i += 1) {
    const byte = bytes[at + i] ?? 0;
    if (!isContinuation(byte)) return -1;
    point = (point << 6) | (byte & 0x3f);
  }
  return point;
}

/** The code point that starts at `at` and its byte length, or null when it is not UTF-8. */
function readPoint(bytes: Uint8Array, at: number): readonly [number, number] | null {
  const lead = bytes[at] ?? 0;
  const form = LEADS.find(([first, last]) => lead >= first && lead <= last);
  if (form === undefined) return null;
  const point = payload(bytes, at, form);
  return isScalar(point, form[4]) ? [point, form[2]] : null;
}

/** The text, or null when the bytes are not valid UTF-8. */
export function decodeUtf8(bytes: Uint8Array): string | null {
  const points: number[] = [];
  let at = 0;
  while (at < bytes.length) {
    const read = readPoint(bytes, at);
    if (read === null) return null;
    points.push(read[0]);
    at += read[1];
  }
  return fromCodePoints(points);
}
