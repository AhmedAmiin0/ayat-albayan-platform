import { PAPER_MAX_BYTES, paperMimeSchema, type StaffPaperError } from '@ab/shared';
import { badRequest } from '@/common/http/errors';
import { sniffMime } from '@/common/storage/file-sniff';
import type { ReceivedFile } from '@/modules/people/staff/papers/store';

const refused = (code: StaffPaperError): Error => badRequest(code);

interface ReadFile {
  path: string;
  size: number;
  head: Uint8Array;
}

/** The file with the kind its first bytes say, or 400: a name and a header prove nothing. */
export function checkedFile({ path, size, head }: ReadFile): ReceivedFile {
  if (size > PAPER_MAX_BYTES) throw refused('paper_too_large');
  const mime = paperMimeSchema.safeParse(sniffMime(head));
  if (!mime.success) throw refused('paper_type');
  return { path, size, mime: mime.data };
}
