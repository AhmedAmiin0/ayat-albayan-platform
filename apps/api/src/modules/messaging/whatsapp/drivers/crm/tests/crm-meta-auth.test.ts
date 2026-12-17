import { describe, expect, it } from 'vitest';
import { metaTokenRefused } from '@/modules/messaging/whatsapp/drivers/crm/crm-meta-auth';

// docs/19 «crm driver»: Meta refusing the CRM's own access token, as the CRM passes it on.

describe('metaTokenRefused', () => {
  it.each([
    'Meta API error: Authentication Error',
    'Meta API error: (#190) Invalid OAuth access token - Cannot parse access token',
    'Meta API error: Error validating access token: Session has expired',
    'Meta API error: (#10) Application does not have permission for this action',
    'Meta API error: (#200) Permissions error',
    'Meta API error: (#0) AuthException',
  ])('meta_error «%s» is the token', (said) => {
    expect(metaTokenRefused('meta_error', said)).toBe(true);
  });

  it.each([
    'Meta API error: (#131026) Message undeliverable',
    'Meta API error: (#132001) Template name does not exist in the translation',
    'Meta API error: (#100) Invalid parameter',
    'Meta API error: (#131000) Something went wrong',
    'Meta API error: (#1000) Unknown',
  ])('meta_error «%s» is the message, not the token', (said) => {
    expect(metaTokenRefused('meta_error', said)).toBe(false);
  });

  it('only the CRM’s meta_error counts, and a missing message is not the token', () => {
    expect(metaTokenRefused('template_malformed', 'Authentication Error')).toBe(false);
    expect(metaTokenRefused('bad_request', 'invalid access token')).toBe(false);
    expect(metaTokenRefused('meta_error', undefined)).toBe(false);
  });
});
