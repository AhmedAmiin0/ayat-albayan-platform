import { t } from '@ab/mobile-kit';
import type { PdfCardInput } from './pdf-card.types';

/** No line while a page shows or loads; after that, the failure or an empty line. */
export const stripNote = (busy: boolean, failed: boolean): string | null => {
  if (busy) return null;
  return failed ? t.inbox.pdf.pageFailed : '';
};

const isFailed = (i: PdfCardInput) => !i.doc && i.error !== null && !i.fetching;
const thumbUri = (i: PdfCardInput) => (i.doc && !i.noThumb ? i.doc.url : null);
const isWaiting = (i: PdfCardInput, uri: string | null, failed: boolean) =>
  uri ? i.loaded !== uri : !i.doc && !failed;

/** What the card shows: page 1's thumb, a spinner until it loads, or the failure line. */
export function pdfCard(i: PdfCardInput) {
  const failed = isFailed(i);
  const uri = thumbUri(i);
  const waiting = isWaiting(i, uri, failed);
  return { failed, uri, waiting, note: stripNote(Boolean(uri) || waiting, failed) };
}

/** The card's width: page 1 fills it from its top (as WhatsApp). */
export const PDF_CARD_WIDTH = 240;
