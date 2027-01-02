import { standInRoutes as routes } from '@ab/shared';
import type { CoverList, KeptInLeave, LeavesWithLessons, StandInTeachers } from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { HrPart } from '@/modules/platform/hr-gate';
import { isTold } from '@/modules/teaching/lessons/store/leave-decision';
import { CoverLists, KeepInLeave, StandInLeaves } from './leaves';
import { StandInOptions } from './teachers';

/**
 * The office's list of lessons inside days off (docs/83 §5). Giving one to a stand-in, moving and
 * cancelling it are today's routes of a lesson; only «as usual» is a route of its own.
 */
@ApiBearerAuth()
@HrPart('leave_lessons')
@Controller()
export class StandInController {
  constructor(
    private readonly leaves: StandInLeaves,
    private readonly covers: CoverLists,
    private readonly options: StandInOptions,
    private readonly keeper: KeepInLeave,
  ) {}

  @Route(routes.leaves)
  list(): Promise<LeavesWithLessons> {
    return this.leaves.list();
  }

  @Route(routes.rows)
  rows(@RouteInput() { params }: RouteInputOf<typeof routes.rows>): Promise<CoverList> {
    return this.covers.of(params.timeOffId);
  }

  @Route(routes.teachers)
  teachers(
    @RouteInput() { params }: RouteInputOf<typeof routes.teachers>,
  ): Promise<StandInTeachers> {
    return this.options.of(params.id);
  }

  @Route(routes.keep)
  @HttpCode(200)
  async keep(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.keep>,
    @CurrentUser() user: AuthUser,
  ): Promise<KeptInLeave> {
    const { time_off_id: timeOffId, expected_starts_at: expectedStartsAt } = body;
    await this.keeper.keep({ lessonId: params.id, timeOffId, expectedStartsAt, actorId: user.id });
    return expectedStartsAt === undefined ? {} : { told: isTold([expectedStartsAt]) };
  }
}
