import { z } from 'zod';
import { ATTENDANCES, GRADES, PROGRAMS } from '@ab/catalog';
import { MAX_JUZ_PARTS, MAX_SEGMENTS, reportContentSchema } from './content';
import { REPORT_PAGE_LINES_MAX, sentPageLine, sentVerseMark } from './page-lines.schemas';
import { REPORT_MARKS_MAX, sentWordMark } from './word-marks.schemas';

// v2 report commands (PUT /reports/:id/v2/draft, POST /reports/:id/v2/submit). camelCase like the
// v1 commands; the identity is never sent (R-REP-01). Notes, homework and the next plan keep the
// v1 columns, the rest lives in `content`.

const longText = z
  .string()
  .trim()
  .max(4000)
  .transform((v) => (v === '' ? null : v))
  .nullish();

/** A saved report's marks may carry a key this build does not know; a sent one may not. */
const sentContent = reportContentSchema
  .extend({
    wordMarks: z.array(sentWordMark).max(REPORT_MARKS_MAX).optional(),
    pageLines: z.array(sentPageLine).max(REPORT_PAGE_LINES_MAX).optional(),
    verseMarks: z.array(sentVerseMark).max(REPORT_PAGE_LINES_MAX).optional(),
  })
  .refine((c) => c.segments.length <= MAX_SEGMENTS, {
    message: 'too_many_segments',
    path: ['segments'],
  })
  .refine((c) => c.juzParts.length <= MAX_JUZ_PARTS, {
    message: 'too_many_juz',
    path: ['juzParts'],
  });

/** Autosave: every field optional; only the fields sent are written. */
export const reportV2DraftSchema = z.object({
  attendance: z.enum(ATTENDANCES).nullish(),
  program: z.enum(PROGRAMS).optional(),
  content: sentContent.optional(),
  overall: z.enum(GRADES).nullish(),
  notes: longText,
  homework: longText,
  nextPlan: longText,
});

/** What a send still lacks: only the attendance (everything else is optional). */
export type V2Problem = 'missing_attendance';
/** Every message the form's own check can give (v2Problem). */
export type V2FormProblem = V2Problem | 'invalid_range' | 'too_many_segments' | 'too_many_juz';

/**
 * Submit: the whole form. Only attendance and program are required; the program's content, the
 * grades and the overall grade are all optional.
 */
export const reportV2SubmitSchema = reportV2DraftSchema
  .extend({
    expectedVersion: z.int().min(0),
    program: z.enum(PROGRAMS),
    content: sentContent.prefault({}),
  })
  .superRefine((r, ctx) => {
    if (!r.attendance)
      ctx.addIssue({ code: 'custom', path: ['attendance'], message: 'missing_attendance' });
  });

export type ReportV2Draft = z.output<typeof reportV2DraftSchema>;
export type ReportV2Submit = z.output<typeof reportV2SubmitSchema>;
/** What a client sends. */
export type ReportV2DraftBody = z.input<typeof reportV2DraftSchema>;
export type ReportV2SubmitBody = z.input<typeof reportV2SubmitSchema>;
