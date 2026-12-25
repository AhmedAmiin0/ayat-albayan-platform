import type { StaffPage } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { StaffAccess, StaffClock } from '@/modules/people/staff/records/access';
import { StaffPeopleRepo, type StaffPageRow } from '@/modules/people/staff/records/store';
import type { StaffListAsk } from './list.types';
import { cursorOf } from './staff-cursor';
import { assertMayFilter, PAGE_SIZE, pageAsk } from './staff-list.ask';
import { toCounts, toStaffRow } from './staff-list.mapper';
import { StaffListShown } from './staff-list.shown';

const nextCursor = (found: readonly StaffPageRow[]): string | null => {
  const last = found[PAGE_SIZE - 1];
  const isMore = last !== undefined && found.length > PAGE_SIZE;
  return isMore ? cursorOf({ name_key: last.name_key, id: last.member_id }) : null;
};

/**
 * GET /hr/staff (docs/81-hr.md §4, §6): one page by name of the people the caller may see, with the
 * counts of the quick chips. The papers of everybody who may be listed are worked out once and
 * serve the rows, the filter and the count.
 */
@Injectable()
export class StaffListService {
  constructor(
    private readonly access: StaffAccess,
    private readonly clock: StaffClock,
    private readonly people: StaffPeopleRepo,
    private readonly shown: StaffListShown,
  ) {}

  async list(q: StaffListAsk, user: AuthUser): Promise<StaffPage> {
    const reader = await this.access.reader(user);
    assertMayFilter(q, reader);
    const clock = await this.clock.read();
    const chips = await this.shown.chips(reader, q.state, clock);
    const [found, tally] = await Promise.all([
      this.people.page(pageAsk(q, reader, chips), clock),
      this.people.counts(reader.leader, clock),
    ]);
    const rows = found.slice(0, PAGE_SIZE);
    const extras = { sees: reader.sees, chips, ...(await this.shown.faces(rows)) };
    return {
      items: rows.map((row) => toStaffRow(row, extras)),
      next_cursor: nextCursor(found),
      counts: toCounts(tally, extras),
      server_now: clock.now.toISOString(),
    };
  }
}
