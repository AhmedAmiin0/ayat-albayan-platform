import type { BookRow } from '@/modules/teaching/student-recordings/lesson-books/store';

// docs/74 «PDF to pages»: what an upload must be and who may mark one uploaded. Pure.

const MiB = 1024 * 1024;
const PDF_MAGIC = new TextEncoder().encode('%PDF-');
/** How many bytes of the stored file the magic check reads. */
export const PDF_MAGIC_BYTES = PDF_MAGIC.length;

export const exceedsMb = (size: number, maxMb: number): boolean => size > maxMb * MiB;

/** Does the stored file start with %PDF-? The client's name and type are never trusted. */
export const isPdfHead = (head: Uint8Array): boolean =>
  head.length >= PDF_MAGIC_BYTES && PDF_MAGIC.every((b, i) => head[i] === b);

interface MarkCheck {
  /** The caller holds books.manage. */
  manage: boolean;
  /** The caller's teachers row; null when the login has none. */
  teacherId: string | null;
  book: Pick<BookRow, 'audience' | 'owner_teacher_id'>;
}

const ownsBook = (c: MarkCheck): boolean =>
  c.teacherId !== null && c.book.audience === 'owner' && c.book.owner_teacher_id === c.teacherId;

export const mayMarkUploaded = (c: MarkCheck): boolean => c.manage || ownsBook(c);

/** A book still waiting for its file: «uploaded» queues it; anything else answers it as it is. */
export const awaitsFile = (book: Pick<BookRow, 'status'>): boolean => book.status === 'processing';
