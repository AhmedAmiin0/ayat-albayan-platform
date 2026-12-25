import { joinBytes } from './join-bytes';

const FORMAT = 'deflate';

/** Far over any board: a packet that swells past this was made to fill the memory. */
const INFLATED_MAX = 8 * 1024 * 1024;

/** Everything `stream` gives for `bytes`; throws past `max`. */
async function through(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
  max = Number.POSITIVE_INFINITY,
): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  // A refused write also fails the read below, which is where it is answered.
  writer.write(new Uint8Array(bytes)).catch(() => undefined);
  writer.close().catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  // A reader, not `for await`: Safari cannot iterate a stream.
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.length;
    if (size > max) throw new RangeError('too_large');
    chunks.push(read.value);
  }
  return joinBytes(chunks);
}

/** Null in a browser that cannot: the message then travels as it is. */
export async function deflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  return through(bytes, new CompressionStream(FORMAT));
}

/** Null for bytes that are not deflated, or are too much inflated, and in a browser that cannot. */
export async function inflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  return through(bytes, new DecompressionStream(FORMAT), INFLATED_MAX).catch(() => null);
}
