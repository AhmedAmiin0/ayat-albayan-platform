import { describe, expect, it } from 'vitest';
import { priceListPdfKey } from '@/modules/finance/pricing/list-pdf/cache';
import type { PdfKeyParts } from '@/modules/finance/pricing/list-pdf/cache';

const FX = { quote: 'USD', rate: 0.25, provider: 'p', fallback: false, ageHours: null } as const;
const DAY = '2026-12-01T00:00:00.000Z';
const PARTS: PdfKeyParts = {
  listId: 'list-1',
  choice: { country: 'EG', students: 1, discount: 0, rounding: 'nearest' },
  list: { currency: 'USD', fx: { ...FX, date: DAY } },
  contact: { whatsapp: '+000 00 000 0000', site: 'example.test' },
  template: '1',
  text: { pdf: { cta: 'a' } },
};

const CHANGES: [string, PdfKeyParts][] = [
  ['price list id', { ...PARTS, listId: 'list-2' }],
  ['country', { ...PARTS, choice: { ...PARTS.choice, country: 'JO' } }],
  ['no country', { ...PARTS, choice: { ...PARTS.choice, country: undefined } }],
  ['currency', { ...PARTS, list: { currency: 'SAR', fx: null } }],
  ['fx date', { ...PARTS, list: { currency: 'USD', fx: { ...FX, date: '2026-12-02' } } }],
  ['students', { ...PARTS, choice: { ...PARTS.choice, students: 2 } }],
  ['discount', { ...PARTS, choice: { ...PARTS.choice, discount: 10 } }],
  ['rounding', { ...PARTS, choice: { ...PARTS.choice, rounding: 'up' } }],
  ['whatsapp', { ...PARTS, contact: { ...PARTS.contact, whatsapp: '+111' } }],
  ['site', { ...PARTS, contact: { whatsapp: PARTS.contact.whatsapp } }],
  ['template version', { ...PARTS, template: '2' }],
  ['fx rate on the same day', { ...PARTS, list: { currency: 'USD', fx: { ...FX, date: DAY, rate: 0.3 } } }],
  ['an admin text override', { ...PARTS, text: { pdf: { cta: 'b' } } }],
];

describe('priceListPdfKey', () => {
  it('is a sha256 hex digest, the same for the same inputs', () => {
    const key = priceListPdfKey(PARTS);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(priceListPdfKey({ ...PARTS, choice: { ...PARTS.choice } })).toBe(key);
  });

  it.each(CHANGES)('a different %s is a different key', (_what, changed) => {
    expect(priceListPdfKey(changed)).not.toBe(priceListPdfKey(PARTS));
  });

  it('contact field order does not matter', () => {
    const contact = { site: 'example.test', whatsapp: '+000 00 000 0000' };
    expect(priceListPdfKey({ ...PARTS, contact })).toBe(priceListPdfKey(PARTS));
  });
});
