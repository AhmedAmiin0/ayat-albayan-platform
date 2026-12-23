import {
  lessonBookRoutes as routes,
  type BookPages,
  type LessonRoomBookList,
  type TypedBookText,
} from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { BookPagesService, RoomBooksService } from './room-books.service';
import { RoomTextService } from './room-text.service';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** A lesson's books in its live room (docs/74). */
@ApiBearerAuth()
@Controller()
export class RoomBooksController {
  constructor(
    private readonly lists: RoomBooksService,
    private readonly pageReads: BookPagesService,
    private readonly textReads: RoomTextService,
  ) {}

  @Route(routes.list)
  list(
    @RouteInput() { params, query }: Input<'list'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonRoomBookList> {
    return this.lists.list({ user, lessonId: params.id, typed: query.typed === '1' });
  }

  /** No login: the room token in the body is the credential, never in the URL. */
  @Route(routes.pages)
  @HttpCode(200)
  pages(@RouteInput() { params, body }: Input<'pages'>): Promise<BookPages> {
    return this.pageReads.pages({ lessonId: params.id, bookId: params.bookId, body });
  }

  /** No login, as `pages`: the room token in the body is the credential. */
  @Route(routes.text)
  @HttpCode(200)
  text(@RouteInput() { params, body }: Input<'text'>): Promise<TypedBookText> {
    return this.textReads.text({ lessonId: params.id, bookId: params.bookId, body });
  }
}
