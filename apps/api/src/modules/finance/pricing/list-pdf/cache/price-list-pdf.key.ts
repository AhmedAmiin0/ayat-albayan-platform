import { createHash } from 'node:crypto';
import type { PdfKeyParts } from './cache.types';

/**
 * sha256 of the parts in one fixed order (docs/71 Part 4): a new version, FX rate, contact, text
 * override or template is a new key, so a cached PDF never shows prices or words out of date.
 */
export function priceListPdfKey(p: PdfKeyParts): string {
  const fx = p.list.fx ?? { date: null, rate: null };
  const parts: unknown[] = [
    p.template,
    p.listId,
    p.choice.country,
    p.list.currency,
    fx.date,
    fx.rate,
    p.choice.students,
    p.choice.discount,
    p.choice.rounding,
    p.contact.whatsapp,
    p.contact.site,
    p.text,
  ];
  const canonical = JSON.stringify(parts.map((v) => v ?? null));
  return createHash('sha256').update(canonical).digest('hex');
}
