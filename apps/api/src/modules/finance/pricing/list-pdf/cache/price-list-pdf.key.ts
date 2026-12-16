import { createHash } from 'node:crypto';
import type { PdfKeyParts } from './cache.types';

/**
 * sha256 of the parts in one fixed order (docs/71 Part 4): a new version, FX day, contact or
 * template is a new key, so a cached PDF is never served for prices it does not show.
 */
export function priceListPdfKey(p: PdfKeyParts): string {
  const canonical = JSON.stringify([
    p.template,
    p.listId,
    p.choice.country ?? null,
    p.list.currency,
    p.list.fx?.date ?? null,
    p.choice.students,
    p.choice.discount,
    p.choice.rounding ?? null,
    p.contact.whatsapp,
    p.contact.site ?? null,
  ]);
  return createHash('sha256').update(canonical).digest('hex');
}
