import type { ReportAttachmentView } from '@ab/shared';
import { t } from '@ab/web-kit';

const mediaKind = (mime: string) => (mime.startsWith('audio/') ? 'audio' : 'image');

/** File kind and its size in MB (one decimal, Western digits). */
export function fileLabel(file: Pick<ReportAttachmentView, 'mime' | 'size'>): string {
  const kind = file.mime === 'application/pdf' ? 'pdf' : mediaKind(file.mime);
  const mb = t.reports.sizeMb.replace('{n}', Math.max(0.1, file.size / 1_048_576).toFixed(1));
  return `${t.reports.fileKind[kind]} · ${mb}`;
}
