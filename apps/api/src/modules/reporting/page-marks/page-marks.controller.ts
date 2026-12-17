import {
  pageMarksRoutes as routes,
  type LessonPageMarksList,
  type SavedPageMarks,
} from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PageMarksService } from './page-marks.service';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** docs/74 «Report»: the marks placed on a lesson book's pages in the room. */
@ApiBearerAuth()
@Controller()
export class PageMarksController {
  constructor(private readonly marks: PageMarksService) {}

  @Route(routes.list)
  list(
    @RouteInput() input: Input<'list'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonPageMarksList> {
    return this.marks.list({ user, lessonId: input.params.id });
  }

  /** 200 for a first save and a replay alike: the body says which. */
  @Route(routes.save)
  @HttpCode(200)
  save(@RouteInput() input: Input<'save'>, @CurrentUser() user: AuthUser): Promise<SavedPageMarks> {
    return this.marks.save({ user, lessonId: input.params.id, body: input.body });
  }
}
