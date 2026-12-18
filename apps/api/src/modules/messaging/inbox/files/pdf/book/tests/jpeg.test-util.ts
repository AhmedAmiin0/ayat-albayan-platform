/** A JPEG's head as poppler writes it: SOI, an APP0 segment, then the SOF0 frame header. */
export function jpegOf(size: { w: number; h: number }): Uint8Array {
  const hi = (n: number) => (n >> 8) & 0xff;
  const app0 = [0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46];
  const sof0 = [0xff, 0xc0, 0x00, 0x11, 0x08, hi(size.h), size.h & 0xff, hi(size.w), size.w & 0xff];
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof0, 0x03, 0x01, 0x22, 0x00]);
}
