import { reportFileUrl } from '@ab/shared';
import { z } from 'zod';
import { type PdfFileKind, pdfFileKindSchema } from './pdf-files.schemas';
import type { PdfAttachmentRow, PdfFile } from './pdf-files.types';

const MB = 1_048_576;

/** The MIME top-level type picks the kind; any other reads as an image, the commonest upload. */
const KIND_BY_TYPE = z.record(z.string(), pdfFileKindSchema).readonly().decode({
  application: 'pdf',
  audio: 'audio',
  image: 'image',
});

const kindOf = (mime: string): PdfFileKind => KIND_BY_TYPE[mime.split('/')[0] ?? ''] ?? 'image';

const byCreated = (a: PdfAttachmentRow, b: PdfAttachmentRow) =>
  Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id);

/**
 * The teacher's files in the order the report page lists them, each linked through the page so
 * the family passes its WhatsApp code first. Empty without a web origin: a relative link in a PDF
 * opens nothing.
 */
export function pdfFiles(input: {
  attachments?: readonly PdfAttachmentRow[];
  origin: string;
  publicId: string;
}): PdfFile[] {
  const { origin, publicId } = input;
  if (!origin) return [];
  return [...(input.attachments ?? [])].sort(byCreated).map((a, i) => ({
    n: i + 1,
    kind: kindOf(a.mime),
    mb: Math.max(0.1, a.size / MB).toFixed(1),
    url: reportFileUrl({ origin, publicId, fileId: a.id }),
  }));
}
