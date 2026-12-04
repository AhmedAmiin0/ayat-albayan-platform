import { pdfBubbleName, pdfMetaLine } from '@ab/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t, A4, imageRatio, useSmallText } from '@ab/mobile-kit';
import { finalError, pdfPageQuery } from '@/inbox/messages/hooks/thread-file';
import { useSeen } from '@/inbox/messages/hooks/seen-rows';
import { problemText } from '@/inbox/messages/photo/MediaNote';
import { mediaProblem } from '@/inbox/messages/photo/media-problem';
import { PDF_CARD_WIDTH, pdfCard } from './pdf-card';
import type { ImageLoadEventData } from 'react-native';
import type { PdfPreviewProps } from './PdfPreview.types';

/** Messages whose PDF thumb was re-signed once after a failed load; kept across a remount. */
const resigned = new Set<string>();

export function usePdfPreview({ message: m, phone, kind }: PdfPreviewProps) {
  const small = useSmallText();
  const client = useQueryClient();
  const query = pdfPageQuery(phone, m.id, 1);
  const first = useQuery({ ...query, enabled: useSeen(m.id) });
  const [noThumb, setNoThumb] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [ratio, setRatio] = useState(A4);
  const [open, setOpen] = useState(false);
  // `?? null`: a test (or a proxy) may answer null, which TanStack keeps as data.
  const doc = first.data ?? null;
  const card = pdfCard({ doc, error: first.error, fetching: first.isFetching, noThumb, loaded });
  const name = pdfBubbleName(m, t.inbox.pdf.untitled);
  // Never the name twice («File / File»): «PDF» until page 1 tells the count and size.
  const meta = doc ? pdfMetaLine(doc, t.inbox.pdf) : t.inbox.pdf.type;
  const resign = () => {
    resigned.add(m.id);
    void client.invalidateQueries({ queryKey: query.queryKey, exact: true });
  };
  return {
    ...card,
    small,
    doc,
    name,
    meta,
    blocked: !doc && finalError(first.error),
    blockedText: problemText(mediaProblem(first.error), kind),
    version: first.dataUpdatedAt,
    thumbHeight: Math.round(PDF_CARD_WIDTH * ratio),
    viewerOpen: open && doc !== null,
    label: `${t.inbox.pdf.open.replace('{name}', name)} · ${meta}`,
    onLoad: (source: ImageLoadEventData['source'], uri: string) => {
      setRatio(imageRatio(source));
      setLoaded(uri);
    },
    onError: () => (resigned.has(m.id) ? setNoThumb(true) : resign()),
    // After a page-load failure a tap only retries; a viewer must never open by itself later.
    show: () => {
      setOpen(!card.failed);
      if (card.failed) void first.refetch();
    },
    close: () => setOpen(false),
  };
}
