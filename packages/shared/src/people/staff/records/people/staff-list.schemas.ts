import { id, instant, localDate } from '@ab/core';
import { z } from 'zod';
import { PAPERS_CHIP_STATES, papersChipSchema } from '../../papers';
import { staffContractSchema } from '../contracts/contracts.schemas';
import { workKindSchema } from '../file/staff-file.schemas';
import { staffJobSchema, staffPersonSchema } from '../staff-person.schemas';

/** working: no last day yet, or one still to come; away: on leave today (needs staff.leave). */
export const STAFF_LIST_STATES = ['working', 'away', 'left'] as const;
export const staffListStateSchema = z.enum(STAFF_LIST_STATES);
export type StaffListState = z.infer<typeof staffListStateSchema>;

/** A row of docs/design/hr/Staff.dc.html; a key the caller has no right to is absent. */
export const staffRowSchema = staffJobSchema.extend({
  /** Who leads the person: the manager named on the row, else the department's leader. */
  manager: staffPersonSchema.nullable(),
  work_kind: workKindSchema.nullable(),
  /** The contract that holds today, null without one; absent without staff.read. */
  contract: staffContractSchema.pick({ kind: true, paid_by: true }).nullable().optional(),
  ended_on: localDate.nullable(),
  /** Absent without staff.papers. */
  papers: papersChipSchema.optional(),
  /** Absent without staff.leave. */
  away_today: z.boolean().optional(),
});
export type StaffRow = z.infer<typeof staffRowSchema>;

/** `waiting`: somebody sent a paper the office has not accepted, whatever the others say. */
export const STAFF_PAPERS_FILTERS = [...PAPERS_CHIP_STATES, 'waiting'] as const;
export const staffPapersFilterSchema = z.enum(STAFF_PAPERS_FILTERS);
export type StaffPapersFilter = z.infer<typeof staffPapersFilterSchema>;

/**
 * GET /hr/staff, by name: `cursor` is the last page's next_cursor. `papers` needs staff.papers and
 * `state=away` staff.leave (403 without), so a filter never tells what a row leaves out.
 */
export const staffListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  department: z.union([id(), z.literal('none')]).optional(),
  state: staffListStateSchema.default('working'),
  papers: staffPapersFilterSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
});
export type StaffListQuery = z.input<typeof staffListQuerySchema>;

export const staffPageSchema = z.object({
  items: z.array(staffRowSchema),
  next_cursor: z.string().nullable(),
  /** The quick chips: of everybody working, whatever the filters; absent as in the rows. */
  counts: z.object({
    working: z.int().min(0),
    papers_ending: z.int().min(0).optional(),
    /** How many of them have sent a paper that waits. */
    papers_waiting: z.int().min(0).optional(),
    away_today: z.int().min(0).optional(),
  }),
  server_now: instant,
});
export type StaffPage = z.infer<typeof staffPageSchema>;
