import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { threadFileQuery } from '@/inbox/messages/hooks/thread-file';
import { photoNote, viewerLabel } from './photo-note';
import type { PhotoPreviewProps } from './PhotoPreview.types';

/**
 * The photos already re-signed once after a failed load, by message: kept across a remount
 * (scroll back).
 */
const resigned = new Set<string>();

export function usePhotoPreview({ message: m, phone, kind }: PhotoPreviewProps) {
  const query = threadFileQuery(phone, m.id);
  const file = useQuery(query);
  const client = useQueryClient();
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const uri = file.data?.url ?? null;
  const resign = () => {
    resigned.add(m.id);
    void client.invalidateQueries({ queryKey: query.queryKey, exact: true });
  };
  return {
    uri,
    version: file.dataUpdatedAt,
    blocked: file.error !== null || broken,
    note: photoNote(file.error, kind),
    busy: loaded !== uri,
    viewerUri: open ? uri : null,
    label: t.inbox.viewMedia.replace('{kind}', kind),
    viewerLabel: viewerLabel(kind, m.body),
    retry: () => {
      setBroken(false);
      void file.refetch();
    },
    onLoad: () => setLoaded(uri),
    onError: () => (resigned.has(m.id) ? setBroken(true) : resign()),
    show: () => (uri ? setOpen(true) : undefined),
    close: () => setOpen(false),
  };
}
