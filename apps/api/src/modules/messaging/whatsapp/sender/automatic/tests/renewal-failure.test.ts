import { describe, expect, it } from 'vitest';
import { renewalFailsAlone, RENEWAL_KEYS } from '@/modules/messaging/whatsapp/sender/automatic';

const PACKAGE = '5b000000-0000-4000-8000-000000000001';
const ADMIN = 'a0000000-0000-4000-8000-000000000001';
const row = (over: Partial<{ dedup_key: string | null; created_by: string | null }> = {}) => ({
  dedup_key: `${RENEWAL_KEYS.link}${PACKAGE}`,
  created_by: null,
  ...over,
});
const why = (error_code: string | null, error_text: string | null = null) => ({
  error_code,
  error_text,
});

describe('renewalFailsAlone: a renewal whose failure is its own', () => {
  it.each(Object.values(RENEWAL_KEYS))('%s held back by Meta (131049): alone', (key) => {
    expect(renewalFailsAlone(row({ dedup_key: `${key}${PACKAGE}` }), why('131049'))).toBe(true);
  });

  it.each(['131026', 'uncertain', 'crm_uncertain', 'crm_meta_error', 'unknown', null])(
    'error code %s: alone',
    (code) => {
      expect(renewalFailsAlone(row(), why(code))).toBe(true);
    },
  );

  it('the CRM passes Meta’s own refusal of the message on in its text: alone', () => {
    const text = 'CRM HTTP 502 meta_error: Meta API error: (#131049) not delivered';
    expect(renewalFailsAlone(row(), why('crm_meta_error', text))).toBe(true);
  });

  it.each([
    ['the account has no payment method', '131042', null],
    ['the token expired', '190', null],
    ['the token lost a permission', '200', null],
    ['the payment refusal behind the CRM', 'crm_meta_error', 'Meta API error: (#131042) payment'],
  ])('%s: every message’s trouble, not its own', (_, code, text) => {
    expect(renewalFailsAlone(row(), why(code, text))).toBe(false);
  });

  it('a message a person wrote, or of another kind, is never one', () => {
    expect(renewalFailsAlone(row({ created_by: ADMIN }), why('131049'))).toBe(false);
    const other = row({ dedup_key: `lesson_rating:${PACKAGE}` });
    expect(renewalFailsAlone(other, why('131049'))).toBe(false);
  });
});
