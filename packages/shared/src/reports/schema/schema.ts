import { z } from 'zod';
import { ATTENDANCES, GRADES, PROGRAMS } from '@ab/catalog';
import { attended, REPORT_RUBRICS, type Rubric } from '../rules';

// Identity is never sent; the API takes it from the lesson (R-REP-01, D1); program is editable.

/** Free text from the form; blank → null so a cleared field really clears. */
const longText = z
  .string()
  .trim()
  .max(4000)
  .transform((v) => (v === '' ? null : v))
  .nullish();
const grade = z.enum(GRADES).nullish();

const gradesShape = Object.fromEntries(REPORT_RUBRICS.map((r) => [r, grade])) as Record<
  Rubric,
  typeof grade
>;

/** PUT /reports/:id/draft. Every field optional: autosave sends what the teacher has so far. */
export const reportDraftSchema = z.object({
  attendance: z.enum(ATTENDANCES).nullish(),
  /** Prefilled from the student; a draft or submit that leaves it out keeps the stored one. */
  program: z.enum(PROGRAMS).optional(),
  recited: longText,
  newMemorization: longText,
  revision: longText,
  theory: longText,
  grades: z.object(gradesShape).partial().optional(),
  overall: grade,
  notes: longText,
  homework: longText,
  nextPlan: longText,
});

/** Required on first send when attended; a sent report may be corrected without them. */
export const REPORT_REQUIRED_TEXT = [
  'recited',
  'newMemorization',
  'revision',
  'notes',
  'homework',
] as const;

/**
 * POST /reports/:id/submit: the whole form. Attendance is required; when the student attended (on
 * time or late) the six rubric grades and the overall grade are required too (`missing_grades`),
 * then the REPORT_REQUIRED_TEXT fields (`missing_text`). `expectedVersion` is the version the form
 * was loaded at (409 `version_conflict` otherwise).
 */
export const reportSubmitSchema = reportDraftSchema
  .extend({ expectedVersion: z.int().min(0) })
  .superRefine((r, ctx) => {
    const issue = submitIssue(r);
    if (issue) ctx.addIssue({ code: 'custom', ...issue });
  });

interface SubmitIssue {
  path: string[];
  message: 'missing_attendance' | 'missing_grades' | 'missing_text';
}

type SubmitInput = z.output<typeof reportDraftSchema> & { expectedVersion: number };

const gradesMissing = (r: SubmitInput): boolean =>
  REPORT_RUBRICS.some((k) => !r.grades?.[k]) || !r.overall;

function textIssue(r: SubmitInput): SubmitIssue | null {
  const blank = REPORT_REQUIRED_TEXT.find((k) => !r[k]);
  return blank === undefined ? null : { path: [blank], message: 'missing_text' };
}

function submitIssue(r: SubmitInput): SubmitIssue | null {
  if (!r.attendance) return { path: ['attendance'], message: 'missing_attendance' };
  if (!attended(r.attendance)) return null;
  if (gradesMissing(r)) return { path: ['grades'], message: 'missing_grades' };
  return r.expectedVersion > 0 ? null : textIssue(r);
}

/** POST /reports/:id/attachments/upload-url: the file the teacher picked (R-REP-02). */
export const ATTACHMENT_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'application/pdf',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/ogg',
  'audio/webm',
  'audio/wav',
] as const;
/** Same as the report-attachments bucket limit (migration 122). */
export const ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024;

export const attachmentUploadSchema = z.object({
  mime: z.enum(ATTACHMENT_MIMES, { message: 'attachment_type' }),
  size: z.int().min(1).max(ATTACHMENT_MAX_BYTES, { message: 'attachment_too_large' }),
});

/** POST /reports/:id/attachments: register a file after its signed upload succeeded. */
export const attachmentRegisterSchema = attachmentUploadSchema.extend({
  path: z.string().min(1),
});

export type ReportDraft = z.output<typeof reportDraftSchema>;
export type ReportSubmit = z.output<typeof reportSubmitSchema>;
export type AttachmentUpload = z.output<typeof attachmentUploadSchema>;
export type AttachmentRegister = z.output<typeof attachmentRegisterSchema>;
