import { id, instant, localDate } from '@ab/core';
import { z } from 'zod';
import { papersChipSchema, papersChipStateSchema } from '../../papers';
import { contractKindSchema } from '../contracts/contracts.schemas';
import { workKindSchema } from '../file/staff-file.schemas';
import { staffJobSchema, staffPersonSchema } from '../staff-person.schemas';

/** working: no last day yet, or one still to come; away: on leave today (needs staff.leave). */
export const STAFF_LIST_STATES = ['working', 'away', 'left'] as const;
export const staffListStateSchema = z.enum(STAFF_LIST_STATES);
export type StaffListState = z.infer<typeof staffListStateSchema>;

/** A row of docs/design/hr/Staff.dc.html; what the caller has no right to is null, never hidden. */
export const staffRowSchema = staffJobSchema.extend({
  manager: staffPersonSchema.nullable(),
  work_kind: workKindSchema.nullable(),
  /** The contract that holds today. */
  contract_kind: contractKindSchema.nullable(),
  ended_on: localDate.nullable(),
  /** null without staff.papers. */
  papers: papersChipSchema.nullable(),
  /** null without staff.leave. */
  away_today: z.boolean().nullable(),
});
export type StaffRow = z.infer<typeof staffRowSchema>;

/**
 * GET /hr/staff, by name: `cursor` is the last page's next_cursor. `papers` needs staff.papers and
 * `state=away` staff.leave (403 without), so a filter never tells what a row leaves out.
 */
export const staffListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  department: z.union([id(), z.literal('none')]).optional(),
  state: staffListStateSchema.default('working'),
  papers: papersChipStateSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
});
export type StaffListQuery = z.input<typeof staffListQuerySchema>;

export const staffPageSchema = z.object({
  items: z.array(staffRowSchema),
  next_cursor: z.string().nullable(),
  /** Of everybody working, whatever the filters; null as in the rows. */
  counts: z.object({
    working: z.int().min(0),
    papers_ending: z.int().min(0).nullable(),
    away_today: z.int().min(0).nullable(),
  }),
  server_now: instant,
});
export type StaffPage = z.infer<typeof staffPageSchema>;
