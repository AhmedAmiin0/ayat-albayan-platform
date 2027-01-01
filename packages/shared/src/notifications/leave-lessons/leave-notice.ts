import { id } from '@ab/core';
import { z } from 'zod';

// Installed builds read no kind they do not know, so the notice goes out under a known one and
// `open` says where it belongs, as for the staff papers.

const OPEN_LEAVE = 'leave_lessons';
const noticeSchema = z.object({ open: z.literal(OPEN_LEAVE), timeOffId: id() });

/** The push and bell data of a leave with lessons that need a decision. */
export const leaveNoticeData = (timeOffId: string): Record<string, string> => ({
  open: OPEN_LEAVE,
  timeOffId,
});

/** The leave such a notice opens; null for any other data. */
export const leaveOfNotice = (data: unknown): string | null =>
  noticeSchema.safeParse(data).data?.timeOffId ?? null;
