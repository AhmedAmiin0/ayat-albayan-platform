import { describe, expect, it } from 'vitest';
import { allowedCrmUrl, isCrmHistoryRow } from '@/modules/messaging/whatsapp/messages/crm-history/crm-history-url';
import { CRM_HOST, crmLink, crmRow } from '@/modules/messaging/whatsapp/messages/crm-history/crm-history.fakes';

// An imported CRM file's body is only its storage link. Only that exact shape, on
// exactly the configured host, is ever fetched (SSRF guard); everything else is refused before fetch.

describe('allowedCrmUrl (the host is the setting, exactly)', () => {
  it('allows the configured host only (case-insensitive setting, trimmed)', () => {
    expect(allowedCrmUrl(crmLink(), CRM_HOST)?.hostname).toBe(CRM_HOST);
    expect(allowedCrmUrl(crmLink(), ` ${CRM_HOST.toUpperCase()} `)?.hostname).toBe(CRM_HOST);
  });

  it.each([
    ['an empty setting (feature off)', crmLink(), ''],
    ['another host', crmLink('a.webp', 'evil.example'), CRM_HOST],
    ['a host that only ends with it', crmLink('a.webp', `evil-${CRM_HOST}`), CRM_HOST],
    ['a sub-domain of it', crmLink('a.webp', `x.${CRM_HOST}`), CRM_HOST],
    ['a host that only starts with it', crmLink('a.webp', `${CRM_HOST}.evil.example`), CRM_HOST],
    ['a parent of the setting', crmLink('a.webp', 'crm.example'), CRM_HOST],
    ['extra text', `see ${crmLink()}`, CRM_HOST],
    ['an IP literal setting', crmLink('a.webp', '169.254.169.254'), '169.254.169.254'],
    ['a localhost setting', crmLink('a.webp', 'localhost'), 'localhost'],
    ['a setting with a scheme', crmLink(), `https://${CRM_HOST}`],
  ])('refuses %s', (_name, body, host) => {
    expect(allowedCrmUrl(body, host)).toBeNull();
  });
});

describe('isCrmHistoryRow', () => {
  it('an inbound row with a mime, no media id and a link body; still one once cached', () => {
    expect(isCrmHistoryRow(crmRow())).toBe(true);
    expect(isCrmHistoryRow(crmRow({ media_path: 'm-crm-1.webp' }))).toBe(true);
  });

  it.each([
    ['a Meta media id', { media_id: 'wamid-1' }],
    ['no mime', { media_mime: null }],
    ['outbound', { direction: 'outbound' as const }],
    ['a caption', { body: 'شكرًا' }],
  ])('not with %s', (_name, over) => {
    expect(isCrmHistoryRow(crmRow(over))).toBe(false);
  });
});
