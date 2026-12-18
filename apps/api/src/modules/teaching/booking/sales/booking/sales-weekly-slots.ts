import type { WeeklySlotsQuery, WeeklySlotsResponse } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { WeeklySlotsService } from '@/modules/teaching/booking/plan/weekly';
import { SalesBookingScope } from './sales-booking.ownership';
import { assertOwnStudents } from './sales-booking.scope';

/** The admin's weekly read for the assistant's days picker, scoped as her slot grid. */
@Injectable()
export class SalesWeeklySlots {
  constructor(
    private readonly scope: SalesBookingScope,
    private readonly grid: WeeklySlotsService,
  ) {}

  /** 403 not_your_student for another assistant's student while enforced; any with renew_any. */
  async weekly(q: WeeklySlotsQuery, user: AuthUser): Promise<WeeklySlotsResponse> {
    const ids = q.studentIds ?? [];
    const scoped = ids.length > 0 && !can(user, 'sales.renew_any');
    if (scoped) assertOwnStudents(ids, await this.scope.of(user));
    return this.grid.weekly(q);
  }
}
