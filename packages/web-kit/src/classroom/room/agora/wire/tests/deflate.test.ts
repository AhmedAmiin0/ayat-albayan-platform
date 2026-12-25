import { afterEach, describe, expect, it, vi } from 'vitest';
import { deflate, inflate } from '@ab/web-kit/classroom/room/agora/wire/deflate';

const text = Uint8Array.from(new TextEncoder().encode('الحمد لله رب العالمين '.repeat(200)));

describe('deflating a payload', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('makes repeated text much smaller and gives it back whole', async () => {
    const small = await deflate(text);
    expect(small?.length).toBeLessThan(text.length / 10);
    expect(await inflate(small ?? text)).toEqual(text);
  });

  it('has nothing to say in a browser without CompressionStream', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    expect(await deflate(text)).toBeNull();
  });

  it('reads as nothing what a browser without DecompressionStream cannot open', async () => {
    const small = await deflate(text);
    vi.stubGlobal('DecompressionStream', undefined);
    expect(await inflate(small ?? text)).toBeNull();
  });

  it('reads damaged bytes as nothing', async () => {
    expect(await inflate(new Uint8Array([1, 2, 3, 4, 5]))).toBeNull();
  });

  it('stops a small packet that would fill the memory', async () => {
    const bomb = await deflate(new Uint8Array(9 * 1024 * 1024));
    expect(bomb?.length).toBeLessThan(20_000);
    expect(await inflate(bomb ?? text)).toBeNull();
  });
});
