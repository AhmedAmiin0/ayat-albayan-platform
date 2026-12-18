import { pageMarksRoutes as routes, type LessonBookPages } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { BookPagesService } from './book-pages.service';

/** docs/78 Part 1: a lesson's marked book pages, read after the lesson. */
@ApiBearerAuth()
@Controller()
export class BookPagesController {
  constructor(private readonly pageReads: BookPagesService) {}

  @Route(routes.bookPages)
  bookPages(
    @RouteInput() input: RouteInputOf<typeof routes.bookPages>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonBookPages> {
    return this.pageReads.pages({ user, lessonId: input.params.id });
  }
}
