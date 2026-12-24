import { sha256Blocks, sha256End, sha256Start } from './sha256-blocks';
import type { Sha256 } from './sha256.port';
import type { ChunkedHashOptions, Sha256State } from './sha256.types';

/** A multiple of 64, small enough that one chunk on a phone engine without a JIT stays brief. */
export const SHA256_CHUNK_BYTES = 64 * 1024;

const nextTurn = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

interface Feed {
  state: Sha256State;
  view: DataView;
  /** Where the whole 64-byte blocks end. */
  whole: number;
}

async function feed(input: Feed, from: number, options: ChunkedHashOptions): Promise<void> {
  if (from >= input.whole) return;
  const to = Math.min(from + SHA256_CHUNK_BYTES, input.whole);
  sha256Blocks(input.state, input.view, { from, to });
  options.onProgress?.(to / input.view.byteLength);
  await (options.pause ?? nextTurn)();
  return feed(input, to, options);
}

/**
 * SHA-256 in plain JavaScript, one chunk per turn of the event loop, so a phone without Web
 * Crypto (Hermes) keeps its room's controls and data messages alive while a book is hashed.
 */
export const chunkedSha256 =
  (options: ChunkedHashOptions = {}): Sha256 =>
  async (bytes, onProgress) => {
    const view = new DataView(bytes);
    const whole = bytes.byteLength - (bytes.byteLength % 64);
    const state = sha256Start();
    await feed({ state, view, whole }, 0, {
      ...options,
      onProgress: onProgress ?? options.onProgress,
    });
    return sha256End(state, new Uint8Array(bytes, whole), bytes.byteLength);
  };
