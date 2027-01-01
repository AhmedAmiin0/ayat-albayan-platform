import { z } from 'zod';

// Installed builds read no kind they do not know, so the notice goes out under a known one and
// `open` says where it belongs. It names neither the person nor the paper (docs/83 §6).

/** The `open` value of a notice that opens the staff papers. */
export const OPEN_STAFF_PAPERS = 'staff_papers';

const WAITING = 'waiting';

const noticeSchema = z.object({ open: z.literal(OPEN_STAFF_PAPERS) });

/** The push and bell data of a staff paper notice. */
export const staffPapersNoticeData = (): Record<string, string> => ({ open: OPEN_STAFF_PAPERS });

/** Of a paper that waits for acceptance: the office's list then shows only whose it is. */
export const waitingPaperNoticeData = (): Record<string, string> => ({
  ...staffPapersNoticeData(),
  list: WAITING,
});

export const opensStaffPapers = (data: unknown): boolean => noticeSchema.safeParse(data).success;

export const isWaitingPaperNotice = (data: unknown): boolean =>
  noticeSchema.extend({ list: z.literal(WAITING) }).safeParse(data).success;
