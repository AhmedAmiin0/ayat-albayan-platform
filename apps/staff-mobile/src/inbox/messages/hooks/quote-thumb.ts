import { type MessageQuote, quoteKindOf } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { pdfPageQuery, threadFileQuery } from '@/inbox/messages/hooks/thread-file';
import { photoBox } from '@/inbox/messages/photo/media-problem';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';

const urlOf = (data: { url: string } | undefined): string | null => data?.url ?? null;

const isPdfQuote = (quote: MessageQuote) => quoteKindOf(quote.media_mime) === 'pdf';

/**
 * The thumb of a quoted photo or PDF, through the bubble's own queries (one
 * cache, no second request). A photo is signed as its bubble is (PhotoPreview); PDF page 1 only
 * from the cache, which the bubble fills once it has been on screen (PdfPreview): a quote never
 * asks a render of its own. A teacher asks nothing (403 media_forbidden). null: icon only.
 */
export function useQuoteThumb(quote: MessageQuote, phone: string): string | null {
  const teacher = useThreadMode().kind === 'teacher';
  const photo = !teacher && photoBox(quote.media_mime) !== null;
  const file = useQuery({ ...threadFileQuery(phone, quote.id), enabled: photo });
  const page = useQuery({ ...pdfPageQuery(phone, quote.id, 1), enabled: false });
  if (photo) return urlOf(file.data);
  return !teacher && isPdfQuote(quote) ? urlOf(page.data) : null;
}
