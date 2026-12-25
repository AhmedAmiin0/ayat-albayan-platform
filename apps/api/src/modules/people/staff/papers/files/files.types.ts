import type { ReceivedFile } from '@/modules/people/staff/papers/store';

/** A path as the client sent it, and the member it must have been signed for. */
export interface SentFile {
  memberId: string;
  path: string;
}

/** Writes the paper of a file that was read and found good. */
export type RecordPaper<T> = (file: ReceivedFile) => Promise<T>;
