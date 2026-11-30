import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { readState, stateKey } from '@/modules/platform/google-sync/oauth/oauth-state';

const KEY = stateKey('fake-service-key');
const NOW = Date.UTC(2026, 9, 22, 10);

const signed = (json: string): string => {
  const body = Buffer.from(json).toString('base64url');
  return `${body}.${createHmac('sha256', KEY).update(body).digest('base64url')}`;
};

describe('OAuth state payload', () => {
  it('keeps only the admin id, the nonce and the expiry of a signed payload', () => {
    const state = signed(JSON.stringify({ u: 'admin-1', n: 'nonce', e: NOW + 1, x: 'extra' }));
    expect(readState({ state, key: KEY, now: NOW })).toEqual({ u: 'admin-1', n: 'nonce', e: NOW + 1 });
  });

  it('refuses a signed payload of the wrong shape', () => {
    const wrong = [
      { u: 'admin-1', n: 'nonce', e: String(NOW + 1) },
      { u: 1, n: 'nonce', e: NOW + 1 },
      { u: 'admin-1', e: NOW + 1 },
    ];
    for (const p of wrong) {
      expect(readState({ state: signed(JSON.stringify(p)), key: KEY, now: NOW })).toBeNull();
    }
    expect(readState({ state: signed('null'), key: KEY, now: NOW })).toBeNull();
    expect(readState({ state: signed('7'), key: KEY, now: NOW })).toBeNull();
  });

  it('refuses a signed body that is not JSON, and an empty body or signature', () => {
    expect(readState({ state: signed('{not json'), key: KEY, now: NOW })).toBeNull();
    const [body = '', mac = ''] = signed('{}').split('.');
    expect(readState({ state: `${body}.`, key: KEY, now: NOW })).toBeNull();
    expect(readState({ state: `.${mac}`, key: KEY, now: NOW })).toBeNull();
  });
});
