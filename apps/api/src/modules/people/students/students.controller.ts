import { studentRoutes as routes } from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { MergeService } from './merge.service';
import { StudentsReadRepo } from './students.read.repo';
import { StudentsService } from './students.service';

/** Admin-only students CRUD + merge (R-STU-01..05). */
@ApiBearerAuth()
@Controller()
export class StudentsController {
  constructor(
    private readonly reads: StudentsReadRepo,
    private readonly students: StudentsService,
    private readonly merges: MergeService,
  ) {}

  @Route(routes.list)
  list(@RouteInput() { query }: RouteInputOf<typeof routes.list>) {
    return this.reads.list(query);
  }

  @Route(routes.statusCounts)
  statusCounts(@RouteInput() { query }: RouteInputOf<typeof routes.statusCounts>) {
    return this.reads.statusCounts(query);
  }

  @Route(routes.teacherOptions)
  teacherOptions() {
    return this.reads.teacherOptions();
  }

  @Route(routes.get)
  get(@RouteInput() { params }: RouteInputOf<typeof routes.get>) {
    return this.reads.profile(params.id);
  }

  @Route(routes.create)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.create>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.students.create(body, user.id);
  }

  @Route(routes.update)
  update(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.update>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.students.update(params.id, body, user.id);
  }

  @Route(routes.remove)
  @HttpCode(204)
  remove(
    @RouteInput() { params }: RouteInputOf<typeof routes.remove>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.students.remove(params.id, user.id);
  }

  @Route(routes.merge)
  merge(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.merge>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.merges.merge({ keptId: params.id, mergedId: body.merged_id, actorId: user.id });
  }
}
