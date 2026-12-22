import { useMutation } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { downloadInvalidRows } from '@/features/messaging/contacts/api';
import type { InvalidDownloadProps } from './InvalidDownload.types';

/** The invalid rows' CSV (built after the preview and after the run), and its failure. */
export function useInvalidDownload({ importId, count }: InvalidDownloadProps) {
  const download = useMutation({ mutationFn: () => downloadInvalidRows(importId) });
  return {
    shown: count > 0,
    label: t.crm.contacts.web.import.download.replace('{n}', String(count)),
    download: () => download.mutate(),
    busy: download.isPending,
    failed: download.isError,
  };
}
