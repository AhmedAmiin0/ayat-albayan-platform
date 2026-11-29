import { describe, expect, it } from 'vitest';
import { hashLinkToken, looksLikeLinkToken, newLinkToken } from '@/common/infra/crypto/link-token';

describe('link token', () => {
  it('mints tokens that pass its own shape check', () => {
    const tokens = [newLinkToken(), newLinkToken(), newLinkToken()];
    expect(tokens.every(looksLikeLinkToken)).toBe(true);
    expect(new Set(tokens).size).toBe(3);
  });

  it('rejects a token one character too long or with a dot', () => {
    expect(looksLikeLinkToken(`${newLinkToken()}a`)).toBe(false);
    expect(looksLikeLinkToken(`${'b'.repeat(31)}.`)).toBe(false);
  });

  it('stores a 64-character hex digest, never the token itself', () => {
    const token = newLinkToken();
    const hash = hashLinkToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashLinkToken(token)).toBe(hash);
  });
});
