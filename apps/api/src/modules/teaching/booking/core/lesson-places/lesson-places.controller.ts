import { lessonPlaceRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { LessonPlacePreviews } from './lesson-places.preview';
import { LessonPlaces } from './lesson-places.service';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

@ApiBearerAuth()
@Controller()
export class LessonPlacesController {
  constructor(
    private readonly places: LessonPlaces,
    private readonly previews: LessonPlacePreviews,
  ) {}

  @Route(routes.students)
  students(@RouteInput() { params }: In<'students'>, @CurrentUser() user: AuthUser) {
    return this.previews.students(params.id, user);
  }

  @Route(routes.preview)
  preview(@RouteInput() { params, query }: In<'preview'>, @CurrentUser() user: AuthUser) {
    return this.previews.preview({ lessonId: params.id, query, user });
  }

  @Route(routes.add)
  @HttpCode(200)
  add(@RouteInput() { params, body }: In<'add'>, @CurrentUser() user: AuthUser) {
    return this.places.add({ lessonId: params.id, body, user });
  }

  @Route(routes.remove)
  @HttpCode(200)
  remove(@RouteInput() { params, body }: In<'remove'>, @CurrentUser() user: AuthUser) {
    return this.places.remove({ lessonId: params.id, body, user });
  }
}
