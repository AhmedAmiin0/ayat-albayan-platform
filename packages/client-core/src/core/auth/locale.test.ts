import { describe, expect, it } from 'vitest';
import { meLocaleOf, meLocaleSend } from './locale';
import { answeringCall } from '../http/testing/answering-call';

describe('meLocaleOf', () => {
  it('reads the language of /auth/me or /portal/me', () => {
    expect(meLocaleOf({ id: 'u', locale: 'en' })).toBe('en');
    expect(meLocaleOf({ kind: 'guardian', students: [], locale: 'ar' })).toBe('ar');
  });

  it('is null when the login never chose a language', () => {
    expect(meLocaleOf({ id: 'u', locale: null })).toBeNull();
  });

  it('is undefined while loading, from an older API, or for an unknown language', () => {
    expect(meLocaleOf(undefined)).toBeUndefined();
    expect(meLocaleOf({ id: 'u' })).toBeUndefined();
    expect(meLocaleOf({ locale: 'fr' })).toBeUndefined();
  });
});

describe('meLocaleSend', () => {
  it('PATCHes /me/locale with the language and answers the stored one', async () => {
    const api = answeringCall({ locale: 'en' });
    await expect(meLocaleSend(api.call)('en')).resolves.toBe('en');
    expect(api.writes()).toEqual([{ method: 'PATCH', path: '/me/locale', body: { locale: 'en' } }]);
  });

  it('refuses an answer that is not a language', async () => {
    await expect(meLocaleSend(answeringCall({ ok: true }).call)('ar')).rejects.toThrow();
  });
});
