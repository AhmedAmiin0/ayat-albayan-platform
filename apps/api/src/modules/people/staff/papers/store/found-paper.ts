import type { StaffPaperError } from '@ab/shared';
import { notFound } from '@/common/http/errors';
import type { StaffPaperRow } from './rows';

const NOT_FOUND: StaffPaperError = 'paper_not_found';

/** The paper, or 404: a deleted one and one of somebody else read as one that never was. */
export function foundPaper(row: StaffPaperRow | null): StaffPaperRow {
  if (row === null) throw notFound(NOT_FOUND);
  return row;
}
