import { z } from 'zod';

/** What a paper write answers besides the shared codes; texts under `hr.papers.errors`. */
export const STAFF_PAPER_ERRORS = [
  'paper_type',
  'paper_too_large',
  'paper_not_uploaded',
  'paper_contract_needed',
  'paper_contract_day',
  'paper_replaces_other',
  'paper_not_waiting',
  'paper_file_gone',
  'paper_kind_office',
  'paper_kind_off',
  'paper_kind_name_taken',
  'paper_not_found',
  'paper_kind_not_found',
] as const;
export const staffPaperErrorSchema = z.enum(STAFF_PAPER_ERRORS);
export type StaffPaperError = z.infer<typeof staffPaperErrorSchema>;
