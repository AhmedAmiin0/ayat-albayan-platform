import { id } from '@ab/core';
import { z } from 'zod';

/** What public.ask_report_paper writes (migration 20261231000100). */
export const reportPaperPayload = z.strictObject({
  report_id: id(),
  /** lesson_reports.paper_round: raised each time the report asks for its PDF. */
  round: z.int().positive(),
  /** Printed, and nobody is told: a report of a restored copy. */
  quiet: z.boolean(),
});
export type ReportPaperPayload = z.infer<typeof reportPaperPayload>;
