import {
  lessonResourceRoutes as staff,
  portalLessonResourceRoutes as portal,
  teacherLessonResourceRoutes as teacher,
  type LessonResourceList,
  type LessonResourceView,
  type SignedUpload,
} from '@ab/shared';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { LessonResourcesAccess } from './lesson-resources.access';
import { LessonResourceReads } from './lesson-resources.reads';
import { LessonResourcesService } from './lesson-resources.service';

type Teacher<K extends keyof typeof teacher> = RouteInputOf<(typeof teacher)[K]>;

/** A lesson's resources: the teacher writes, the teacher, staff and the family read. */
@ApiBearerAuth()
@Controller()
export class LessonResourcesController {
  constructor(
    @Inject(LessonResourcesAccess) private readonly access: LessonResourcesAccess,
    @Inject(LessonResourceReads) private readonly reads: LessonResourceReads,
    @Inject(LessonResourcesService) private readonly resources: LessonResourcesService,
  ) {}

  @Route(teacher.list)
  async teacherList(
    @RouteInput() { params }: Teacher<'list'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonResourceList> {
    const lesson = await this.access.teacher({ user, lessonId: params.id });
    return this.reads.list(lesson.id);
  }

  @Route(teacher.uploadUrl)
  @HttpCode(200)
  uploadUrl(
    @RouteInput() { params, body }: Teacher<'uploadUrl'>,
    @CurrentUser() user: AuthUser,
  ): Promise<SignedUpload> {
    return this.resources.uploadUrl({ user, lessonId: params.id, file: body });
  }

  @Route(teacher.create)
  create(
    @RouteInput() { params, body }: Teacher<'create'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonResourceView> {
    return this.resources.create({ user, lessonId: params.id, body });
  }

  @Route(teacher.remove)
  @HttpCode(204)
  async remove(
    @RouteInput() { params }: Teacher<'remove'>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.resources.remove({ user, resourceId: params.id });
  }

  @Route(staff.list)
  async staffList(
    @RouteInput() { params }: RouteInputOf<typeof staff.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonResourceList> {
    const lesson = await this.access.staff({ user, lessonId: params.id });
    return this.reads.list(lesson.id);
  }

  @Route(portal.list)
  async portalList(
    @RouteInput() { params }: RouteInputOf<typeof portal.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonResourceList> {
    const call = { user, studentId: params.id, lessonId: params.lessonId };
    return this.reads.list(await this.access.portal(call));
  }
}
