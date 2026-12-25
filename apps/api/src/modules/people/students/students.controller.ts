import { studentRoutes as routes } from '@ab/shared';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { DB, type Db } from '@/common/db/db.module';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { MergeService } from './merge.service';
import { countStudentsByStatus, getStudentProfile, listStudents } from './students.repo';
import { StudentsService } from './students.service';
import { StudentsSettings } from './students.settings';

/** Admin-only students CRUD + merge (R-STU-01..05). */
@ApiBearerAuth()
@Controller()
export class StudentsController {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly students: StudentsService,
    private readonly merges: MergeService,
    private readonly settings: StudentsSettings,
  ) {}

  @Route(routes.list)
  list(@RouteInput() { query }: RouteInputOf<typeof routes.list>) {
    return listStudents(this.db, query);
  }

  @Route(routes.statusCounts)
  statusCounts(@RouteInput() { query }: RouteInputOf<typeof routes.statusCounts>) {
    return countStudentsByStatus(this.db, query);
  }

  @Route(routes.teacherOptions)
  teacherOptions(@RouteInput() { query }: RouteInputOf<typeof routes.teacherOptions>) {
    return this.students.teachersFor(query);
  }

  @Route(routes.get)
  async get(@RouteInput() { params }: RouteInputOf<typeof routes.get>) {
    const { meeting_link_auto: auto } = await this.settings.read();
    return getStudentProfile(this.db, params.id, auto);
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
