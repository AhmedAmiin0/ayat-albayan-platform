import { APP_SIDE_ROLES, type Permission } from '@ab/catalog';
import { hasLeft } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { StaffPeopleRepo, type StaffPersonRow } from '@/modules/people/staff/records/store';
import type { StaffReader, StaffReading, StaffSees } from './access.types';
import { StaffClock } from './staff-clock.settings';

const READS_EVERYBODY: readonly Permission[] = ['staff.read', 'staff.papers'];
const readsEverybody = (user: AuthUser): boolean => READS_EVERYBODY.some((key) => can(user, key));

const isStaffLogin = ({ role }: AuthUser): boolean =>
  role !== null && APP_SIDE_ROLES.staff.includes(role);

function there(person: StaffPersonRow | null): StaffPersonRow {
  if (person === null) throw notFound('staff_not_found');
  return person;
}

const isWithin = (reader: StaffReader, person: StaffPersonRow): boolean =>
  reader.leader === null || person.leader_id === reader.leader;

/**
 * The one answer to «may this caller read or write this member's file» (docs/83-hr.md §4). A key
 * opens everybody; without one a person still working opens those they lead (staff_leader_of).
 * Whoever may not see a file gets the 404 of one that is not there, never a 403.
 */
@Injectable()
export class StaffAccess {
  constructor(
    private readonly people: StaffPeopleRepo,
    private readonly clock: StaffClock,
  ) {}

  /** Whose files the caller reads and which fields of them; 404 for anyone who reads none. */
  async reader(user: AuthUser): Promise<StaffReader> {
    const leader = readsEverybody(user) ? null : (await this.working(user)).id;
    return { leader, sees: this.sees(user) };
  }

  sees(user: AuthUser): StaffSees {
    return {
      contracts: can(user, 'staff.read'),
      papers: can(user, 'staff.papers'),
      away: can(user, 'staff.leave'),
    };
  }

  async toRead(user: AuthUser, id: string): Promise<StaffReading> {
    const reader = await this.reader(user);
    const person = there(await this.people.person(id));
    if (!isWithin(reader, person)) throw notFound('staff_not_found');
    return { person, reader };
  }

  /** A leader reads and never writes. */
  async toWrite(user: AuthUser, id: string): Promise<StaffPersonRow> {
    if (!can(user, 'staff.write')) throw notFound('staff_not_found');
    return there(await this.people.person(id));
  }

  /**
   * The caller's own row, also after their last day. A family's login opens by a code to a number
   * the office may change, so it has no file, whoever it is (docs/83-hr.md §4).
   */
  async own(user: AuthUser): Promise<StaffPersonRow> {
    if (!isStaffLogin(user)) throw notFound('staff_not_found');
    return there(await this.people.ofLogin(user.id));
  }

  private async working(user: AuthUser): Promise<StaffPersonRow> {
    const [own, clock] = await Promise.all([this.own(user), this.clock.read()]);
    if (hasLeft(own, clock)) throw notFound('staff_not_found');
    return own;
  }
}
