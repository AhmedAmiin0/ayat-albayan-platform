import type { staffListQuerySchema, StaffPerson } from '@ab/shared';
import type { z } from 'zod';
import type { StaffSees } from '@/modules/people/staff/records/access';
import type { PapersStand } from '@/modules/people/staff/records/shown';

/** The list's query as the route parsed it. */
export type StaffListAsk = z.output<typeof staffListQuerySchema>;

/** The state of papers by staff row; who has left is in it only where they are listed. */
export type StaffChips = ReadonlyMap<string, PapersStand>;

/** What a page shows beside its rows. */
export interface StaffListExtras {
  sees: StaffSees;
  chips: StaffChips;
  photos: ReadonlyMap<string, string>;
  leaders: ReadonlyMap<string, StaffPerson>;
}

export interface StaffTally {
  working: number;
  away_today: number;
}
