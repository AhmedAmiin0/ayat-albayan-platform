import { id, instant, localDate } from '@ab/core';
import { z } from 'zod';
import { lastDayStateSchema } from '../last-day';

export const PAPER_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export const paperMimeSchema = z.enum(PAPER_MIMES);
export type PaperMime = z.infer<typeof paperMimeSchema>;
export const PAPER_MAX_BYTES = 10 * 1024 * 1024;

const kindRef = z.object({ id: id(), name: z.string() });

/** One paper of a person; its picture only through …/open, which writes who opened it first. */
export const staffPaperSchema = z.object({
  id: id(),
  kind: kindRef,
  valid_until: localDate.nullable(),
  state: lastDayStateSchema,
  days_left: z.int().nullable(),
  mime: paperMimeSchema,
  size: z.int(),
  added_at: instant,
});
export type StaffPaper = z.infer<typeof staffPaperSchema>;

/** The papers that run or ended (never the replaced ones), and what the person may still add. */
export const staffPapersSchema = z.object({
  items: z.array(staffPaperSchema),
  /** The required kinds with no paper. */
  missing: z.array(kindRef),
  /** The active kinds meant for this person: the choices of a new paper. */
  kinds: z.array(kindRef),
});
export type StaffPapers = z.infer<typeof staffPapersSchema>;

/** POST …/papers/upload-url: signed for exactly this file; the server reads the bytes again. */
export const staffPaperUploadSchema = z.object({
  mime: z.enum(PAPER_MIMES, { message: 'paper_type' }),
  size: z.int().min(1).max(PAPER_MAX_BYTES, { message: 'paper_too_large' }),
});
export type StaffPaperUpload = z.infer<typeof staffPaperUploadSchema>;

/** POST …/papers: the stored file becomes a paper; the old one it replaces is kept hidden. */
export const staffPaperCreateSchema = z.object({
  kind_id: id(),
  path: z.string().min(1).max(500),
  valid_until: localDate.nullable(),
  replaces_id: id().optional(),
});
export type StaffPaperCreate = z.infer<typeof staffPaperCreateSchema>;

/** The address lives 60 seconds (docs/81 §6). */
export const staffPaperOpenSchema = z.object({ url: z.url() });
export type StaffPaperOpen = z.infer<typeof staffPaperOpenSchema>;
