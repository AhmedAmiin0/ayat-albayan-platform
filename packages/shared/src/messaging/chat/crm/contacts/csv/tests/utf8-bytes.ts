/** UTF-8 bytes of a text, written out so the tests need no platform encoder. */
export function utf8(text: string): Uint8Array {
  const out: number[] = [];
  for (const ch of text) out.push(...bytesOf(ch.codePointAt(0) ?? 0));
  return Uint8Array.from(out);
}

const tail = (point: number, shift: number): number => 0x80 | ((point >> shift) & 0x3f);

function bytesOf(point: number): number[] {
  if (point < 0x80) return [point];
  if (point < 0x800) return [0xc0 | (point >> 6), tail(point, 0)];
  if (point < 0x10000) return [0xe0 | (point >> 12), tail(point, 6), tail(point, 0)];
  return [0xf0 | (point >> 18), tail(point, 12), tail(point, 6), tail(point, 0)];
}
