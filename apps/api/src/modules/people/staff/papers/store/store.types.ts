import type {
  MyPaperCreate,
  PaperMime,
  StaffPaperCreate,
  staffPaperKindCreateSchema,
  staffPaperKindPatchSchema,
} from '@ab/shared';
import type { z } from 'zod';

/** A paper only as this member's: a paper of somebody else is not found. */
export interface StaffPaperRef {
  memberId: string;
  id: string;
}

/** A file as the store has it; its first bytes decided the kind, not what the client said. */
export interface ReceivedFile {
  path: string;
  mime: PaperMime;
  size: number;
}

export type SentPaper = Omit<MyPaperCreate, 'path'> & { file: ReceivedFile };
export type AddedPaper = Omit<StaffPaperCreate, 'path'> & { file: ReceivedFile };

export interface OpenedPaper {
  memberId: string;
  paperId: string;
  openedBy: string;
}

export interface EndingDays {
  from: string;
  until: string;
}

/** The bodies as they were parsed: each reminder day once, the longest first. */
export type PaperKindFields = z.output<typeof staffPaperKindCreateSchema>;
export type PaperKindChange = z.output<typeof staffPaperKindPatchSchema>;
