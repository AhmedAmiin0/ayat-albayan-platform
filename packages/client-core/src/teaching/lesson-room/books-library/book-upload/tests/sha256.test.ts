import { describe, expect, it } from 'vitest';
import { subtleSha256 } from '..';

describe('subtleSha256', () => {
  it('gives the lower-case hex digest the API expects as the version', async () => {
    const abc = new TextEncoder().encode('abc').buffer;
    await expect(subtleSha256(abc)).resolves.toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('keeps the leading zeros of each byte', async () => {
    const digest = await subtleSha256(new ArrayBuffer(0));
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });
});
