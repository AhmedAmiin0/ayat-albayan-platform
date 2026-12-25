import type { TablesInsert, TablesUpdate } from '@ab/db';
import type { StaffContractCreate, StaffEndKind, StaffListState } from '@ab/shared';

/** What the page function is asked: `leader` cuts the rows to one leader's people. */
export interface StaffPageAsk {
  leader: string | null;
  search: string | null;
  /** The digits of the search, looked for inside a phone number. */
  digits: string | null;
  department: string | null;
  noDepartment: boolean;
  state: StaffListState;
  /** Only these people, or null for no such cut. */
  ids: string[] | null;
  after: StaffKeyset | null;
  limit: number;
}

/** The last row of a page: its folded name and its id. */
export interface StaffKeyset {
  name_key: string;
  id: string;
}

export interface StaffFactsAsk {
  leader: string | null;
  /** null: everybody still working, or with `left` everybody who has left. */
  ids: string[] | null;
  left?: boolean;
}

export interface StaffLink {
  teacher_id: string | null;
  profile_id: string | null;
}

export type StaffMemberInsert = Omit<TablesInsert<'staff_members'>, 'created_by' | 'version'>;
export type StaffMemberUpdate = Omit<TablesUpdate<'staff_members'>, 'version'>;

export interface StaffMemberChange {
  id: string;
  /** The version the caller read; the row must still have it. */
  version: number;
  patch: StaffMemberUpdate;
}

export interface StaffContractRef {
  memberId: string;
  id: string;
}

export interface StaffContractChange {
  ref: StaffContractRef;
  /** `updated_at` of the row the change was worked out from. */
  readAt: string;
  contract: StaffContractCreate;
}

/** A row and the version of it that was read. */
export interface StaffVersion {
  id: string;
  version: number;
}

/** The last day of work, written over the version that was read. */
export interface StaffEndChange extends StaffVersion {
  day: string;
  kind: StaffEndKind;
}
