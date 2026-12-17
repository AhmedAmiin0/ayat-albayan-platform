import {
  wordMarksRoutes as routes,
  type LessonWordMarksList,
  type SavedWordMarks,
} from '@ab/shared/mushaf';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { WordMarksService } from './word-marks.service';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** docs/73 «Saving and the report»: the shared Quran page's marks on the lesson. */
@ApiBearerAuth()
@Controller()
export class WordMarksController {
  constructor(private readonly marks: WordMarksService) {}

  /** 200 for a first save and a replay alike: the body says which. */
  @Route(routes.save)
  @HttpCode(200)
  save(
    @RouteInput() { params, body }: Input<'save'>,
    @CurrentUser() user: AuthUser,
  ): Promise<SavedWordMarks> {
    return this.marks.save({ user, lessonId: params.id, body });
  }

  @Route(routes.list)
  list(
    @RouteInput() { params }: Input<'list'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonWordMarksList> {
    return this.marks.list({ user, lessonId: params.id });
  }
}
