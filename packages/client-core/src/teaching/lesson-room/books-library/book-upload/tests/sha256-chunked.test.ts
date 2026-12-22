import { describe, expect, it, vi } from 'vitest';
import { chunkedSha256, SHA256_CHUNK_BYTES } from '../sha256.chunked.adapter';
import { subtleSha256 } from '../sha256.subtle.adapter';

const bytesOf = (text: string): ArrayBuffer => new TextEncoder().encode(text).slice().buffer;
/** Random bytes, filled in the 64 KiB pieces getRandomValues takes at most. */
function randomBytes(n: number): ArrayBuffer {
  const bytes = new Uint8Array(n);
  for (let at = 0; at < n; at += 65536) crypto.getRandomValues(bytes.subarray(at, at + 65536));
  return bytes.buffer;
}

describe('chunkedSha256: the hash on a phone, whose engine has no Web Crypto', () => {
  it('matches the standard test vectors', async () => {
    const hash = chunkedSha256();
    expect(await hash(bytesOf(''))).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(await hash(bytesOf('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(await hash(bytesOf('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'))).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });

  it('agrees with Web Crypto at every padding edge (55, 56, 63, 64, 65 bytes)', async () => {
    const hash = chunkedSha256();
    for (const n of [55, 56, 63, 64, 65, 119, 120]) {
      const bytes = randomBytes(n);
      expect(await hash(bytes)).toBe(await subtleSha256(bytes));
    }
  });

  it('a file of several chunks hashes the same as in one piece', async () => {
    const bytes = randomBytes(SHA256_CHUNK_BYTES * 2 + 1234);
    expect(await chunkedSha256()(bytes)).toBe(await subtleSha256(bytes));
  });

  it('gives the event loop back between chunks and says how far it is', async () => {
    const pause = vi.fn(async () => undefined);
    const onProgress = vi.fn();
    const size = SHA256_CHUNK_BYTES * 3;
    await chunkedSha256({ pause, onProgress })(new ArrayBuffer(size));
    expect(pause).toHaveBeenCalledTimes(3);
    expect(onProgress.mock.calls.map(([done]) => done)).toEqual([1 / 3, 2 / 3, 1]);
  });
});
