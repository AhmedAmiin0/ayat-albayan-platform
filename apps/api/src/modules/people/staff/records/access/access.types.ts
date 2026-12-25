import type { StaffPersonRow } from '@/modules/people/staff/records/store';

/** Which cut fields a caller gets, each by its own key; what is not seen is absent. */
export interface StaffSees {
  contracts: boolean;
  papers: boolean;
  away: boolean;
}

/** Somebody who may read staff files: everybody's, or only those of the people they lead. */
export interface StaffReader {
  /** The reader's own staff row when it is all that lets them in; null reads everybody. */
  leader: string | null;
  sees: StaffSees;
}

export interface StaffReading {
  person: StaffPersonRow;
  reader: StaffReader;
}

/** One line about a staff file or what stands beside it: of `fields` only the names are kept. */
export interface StaffLine {
  actorId: string;
  entityId: string;
  /** The table the id is of; a staff file when absent. */
  entity?: 'staff_members' | 'staff_departments' | 'staff_paper_kinds';
  action: string;
  fields?: object;
}
