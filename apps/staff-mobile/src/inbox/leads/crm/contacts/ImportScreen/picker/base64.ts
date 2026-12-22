// Hermes has btoa; a 5 MB file is fed to it in slices so no argument list overflows the stack.
const SLICE = 0x8000;

/** The bytes as base64 (the upload's `data_base64`). */
export function toBase64(bytes: ArrayBuffer): string {
  const all = new Uint8Array(bytes);
  const slices = Array.from({ length: Math.ceil(all.length / SLICE) }, (_, i) =>
    String.fromCharCode(...all.subarray(i * SLICE, (i + 1) * SLICE)),
  );
  return btoa(slices.join(''));
}
