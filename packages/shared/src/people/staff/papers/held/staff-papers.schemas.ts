import { id, instant, localDate } from '@ab/core';
import { z } from 'zod';
import { paperKindRefSchema } from '../paper-kinds';
import { staffPaperStateSchema } from '../paper-state';

export const PAPER_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export const paperMimeSchema = z.enum(PAPER_MIMES);
export type PaperMime = z.infer<typeof paperMimeSchema>;
export const PAPER_MAX_BYTES = 10 * 1024 * 1024;

const TITLE_MAX = 80;

/** One paper of a person; its picture only through …/open, which writes who opened it first. */
export const staffPaperSchema = z.object({
  id: id(),
  kind: paperKindRefSchema,
  /** Shown instead of the kind's name. */
  title: z.string().nullable(),
  contract_id: id().nullable(),
  /** A contract paper's is its contract's; a waiting one's is only what the person wrote. */
  valid_until: localDate.nullable(),
  state: staffPaperStateSchema,
  days_left: z.int().nullable(),
  mime: paperMimeSchema,
  size: z.int(),
  added_at: instant,
  /**
   * A copy of this file is in the weekly Google Drive copy, or may be. That copy never drops a file,
   * so deleting the paper leaves it. Only in the office's answer, absent in the own one.
   */
  backed_up: z.boolean().optional(),
  /**
   * The person has left and the keep time of the kind is over, so deleting it is proposed. Only in
   * the office's answer.
   */
  past_keep: z.boolean().optional(),
});
export type StaffPaper = z.infer<typeof staffPaperSchema>;

/**
 * Somebody's papers, or the own ones: those that wait, run or ended, never the replaced ones, and
 * the active kinds meant for the person. The own answer leaves the contract kind out, because only
 * the office adds one.
 */
export const staffPapersSchema = z.object({
  papers: z.array(staffPaperSchema),
  /** `missing`: required, with no accepted paper. */
  kinds: z.array(paperKindRefSchema.extend({ missing: z.boolean() })),
  /** The replaced ones past their keep time, and no others. Only in the office's answer. */
  replaced: z.array(staffPaperSchema).optional(),
});
export type StaffPapers = z.infer<typeof staffPapersSchema>;

/** POST …/papers/upload-url: signed for exactly this file; the server reads the bytes again. */
export const staffPaperUploadSchema = z.object({
  mime: z.enum(PAPER_MIMES, { message: 'paper_type' }),
  size: z.int().min(1).max(PAPER_MAX_BYTES, { message: 'paper_too_large' }),
});
export type StaffPaperUpload = z.infer<typeof staffPaperUploadSchema>;

/** POST /hr/me/papers: it waits for the office; 400 paper_kind_office for a contract. */
export const myPaperCreateSchema = z.object({
  kind_id: id(),
  path: z.string().min(1).max(500),
  title: z.string().trim().min(1).max(TITLE_MAX).nullish(),
  valid_until: localDate.nullish(),
});
export type MyPaperCreate = z.infer<typeof myPaperCreateSchema>;

/**
 * POST /hr/staff/:id/papers: accepted at once; the older paper of the kind it replaces is hidden.
 * `contract_id` is needed for the kind `contract` and refused for any other.
 */
export const staffPaperCreateSchema = myPaperCreateSchema
  .extend({ replaces: id().nullish(), contract_id: id().nullish() })
  .refine((paper) => !(paper.contract_id && paper.valid_until), {
    message: 'paper_contract_day',
    path: ['valid_until'],
  });
export type StaffPaperCreate = z.infer<typeof staffPaperCreateSchema>;

/** POST …/:paperId/accept: without `valid_until` the day the person wrote stays; null = none. */
export const staffPaperAcceptSchema = z.object({
  valid_until: localDate.nullish(),
  replaces: id().nullish(),
});
export type StaffPaperAccept = z.infer<typeof staffPaperAcceptSchema>;

/** How the page showed a paper: a delete meant for a waiting one never takes an accepted one. */
export const paperSeenSchema = z.enum(['waiting', 'accepted']);
export type PaperSeen = z.infer<typeof paperSeenSchema>;

/** The address lives 60 seconds (docs/81 §6). */
export const staffPaperOpenSchema = z.object({ url: z.url() });
export type StaffPaperOpen = z.infer<typeof staffPaperOpenSchema>;
