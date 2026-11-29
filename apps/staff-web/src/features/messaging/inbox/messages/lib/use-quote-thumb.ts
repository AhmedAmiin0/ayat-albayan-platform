import { baseMime, quoteKindOf, type MessageQuote } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { threadFileQuery } from '@/features/messaging/inbox/api/api';
import { threadPdfPageQuery } from '@/features/messaging/inbox/api/api.files';

/** A photo the browser draws (HEIC stays a named link, as in the bubble). */
const drawable = (mime: string): boolean =>
  mime.startsWith('image/') && baseMime(mime) !== 'image/heic';
const photoUrl = (file?: { mime: string; url: string }): string | null =>
  file && drawable(file.mime) ? file.url : null;

/**
 * The thumb of a quoted photo or PDF: the same queries as the bubble, read from
 * the cache only, so a quote shows it once the bubble's file was opened or its PDF card was on
 * screen; a quote never asks on its own. Anything else, or nothing cached: null (the icon stays).
 */
export function useQuoteThumb(quote: MessageQuote, phone: string): string | null {
  const kind = quoteKindOf(quote.media_mime);
  const file = useQuery({ ...threadFileQuery(phone, quote.id), enabled: false });
  const page = useQuery({ ...threadPdfPageQuery(phone, quote.id, 1), enabled: false });
  const thumbs: Partial<Record<string, () => string | null>> = {
    image: () => photoUrl(file.data),
    pdf: () => page.data?.url ?? null,
  };
  return thumbs[kind ?? '']?.() ?? null;
}
