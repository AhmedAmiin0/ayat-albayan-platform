import {
  meetingBookRoutes as routes,
  type BookPages,
  type MeetingRoomBookList,
  type TypedBookText,
} from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { MeetingBooksService } from './meeting-books.service';
import { MeetingPagesService } from './meeting-pages.service';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** An internal meeting's books in its live room (docs/82 §3). */
@ApiBearerAuth()
@Controller()
export class MeetingBooksController {
  constructor(
    private readonly lists: MeetingBooksService,
    private readonly reads: MeetingPagesService,
  ) {}

  @Route(routes.list)
  list(
    @RouteInput() { params, query }: Input<'list'>,
    @CurrentUser() user: AuthUser,
  ): Promise<MeetingRoomBookList> {
    return this.lists.list({ user, meetingId: params.id, typed: query.typed === '1' });
  }

  /** No login: the room token in the body is the credential, never in the URL. */
  @Route(routes.pages)
  @HttpCode(200)
  pages(@RouteInput() { params, body }: Input<'pages'>): Promise<BookPages> {
    return this.reads.pages({ meetingId: params.id, bookId: params.bookId, body });
  }

  /** No login, as `pages`: the room token in the body is the credential. */
  @Route(routes.text)
  @HttpCode(200)
  text(@RouteInput() { params, body }: Input<'text'>): Promise<TypedBookText> {
    return this.reads.text({ meetingId: params.id, bookId: params.bookId, body });
  }
}
