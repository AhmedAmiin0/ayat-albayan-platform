import {
  bookLibraryRoutes as routes,
  ownBookRoutes,
  type BookUploadTicket,
  type LessonBook,
  type LessonBookList,
  type TypedBookText,
} from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { BookUploadService } from './book-upload.service';
import { LibraryService } from './library.service';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;
type OwnInput = RouteInputOf<typeof ownBookRoutes.uploadUrl>;

/** The lesson book library (docs/74) and a teacher's own upload from the room. */
@ApiBearerAuth()
@Controller()
export class LibraryController {
  constructor(
    private readonly library: LibraryService,
    private readonly uploads: BookUploadService,
  ) {}

  @Route(routes.list)
  list(): Promise<LessonBookList> {
    return this.library.list();
  }

  @Route(routes.uploadUrl)
  @HttpCode(200)
  uploadUrl(
    @RouteInput() { body }: Input<'uploadUrl'>,
    @CurrentUser() user: AuthUser,
  ): Promise<BookUploadTicket> {
    return this.uploads.start({ user, body, own: false });
  }

  @Route(ownBookRoutes.uploadUrl)
  @HttpCode(200)
  ownUploadUrl(
    @RouteInput() { body }: OwnInput,
    @CurrentUser() user: AuthUser,
  ): Promise<BookUploadTicket> {
    return this.uploads.start({ user, body, own: true });
  }

  @Route(routes.uploaded)
  @HttpCode(200)
  uploaded(
    @RouteInput() { params }: Input<'uploaded'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonBook> {
    return this.uploads.uploaded({ user, id: params.id });
  }

  @Route(routes.assign)
  assign(@RouteInput() { params, body }: Input<'assign'>): Promise<LessonBook> {
    return this.library.assign(params.id, body);
  }

  @Route(routes.patch)
  patch(@RouteInput() { params, body }: Input<'patch'>): Promise<LessonBook> {
    return this.library.patch(params.id, body);
  }

  @Route(routes.text)
  text(@RouteInput() { params }: Input<'text'>): Promise<TypedBookText> {
    return this.library.text(params.id);
  }

  @Route(routes.retry)
  @HttpCode(200)
  retry(@RouteInput() { params }: Input<'retry'>): Promise<LessonBook> {
    return this.library.retry(params.id);
  }
}
