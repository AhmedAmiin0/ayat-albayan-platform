import {
  portalRoutes as routes,
  type PortalHistory,
  type PortalHome,
  type PortalLessons,
  type PortalRoomLink,
} from '@ab/shared';
import type { RoomJoinResult } from '@ab/schedule';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput } from '@/common/http/route';
import { PortalHistoryService } from './history/portal-history.service';
import { PortalHomeService } from './home/portal-home.service';
import { PortalLessonsService } from './lessons/portal-lessons.service';
import type { Input } from './portal.types';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/**
 * The family portal (docs/31): a guardian login (their students) or a student login (itself),
 * through the self.portal scope key that only those base roles carry. Every :id is resolved by
 * PortalScopes first (404 student_not_found for anyone else's). Responses are whitelists: no notes,
 * internal reasons, teacher contacts or other families; money only on the package of a guardian or
 * an adult student (docs/50).
 */
@ApiBearerAuth()
@Controller()
export class PortalController {
  constructor(
    @Inject(PortalHomeService) private readonly home: PortalHomeService,
    @Inject(PortalLessonsService) private readonly lessons: PortalLessonsService,
    @Inject(PortalHistoryService) private readonly past: PortalHistoryService,
  ) {}

  @Route(routes.home)
  me(@CurrentUser() user: AuthUser): Promise<PortalHome> {
    return this.home.home(user);
  }

  @Route(routes.lessons)
  upcoming(
    @RouteInput() { params }: Input<'lessons'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PortalLessons> {
    return this.lessons.upcoming({ user, studentId: params.id });
  }

  @Route(routes.history)
  history(
    @RouteInput() { params, query }: Input<'history'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PortalHistory> {
    return this.past.history({ user, studentId: params.id, query });
  }

  @Route(routes.join)
  @HttpCode(200)
  join(
    @RouteInput() { params }: Input<'join'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RoomJoinResult> {
    return this.lessons.join({ user, studentId: params.id, lessonId: params.lessonId });
  }

  @Route(routes.roomLink)
  @HttpCode(200)
  roomLink(
    @RouteInput() { params }: Input<'roomLink'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PortalRoomLink> {
    return this.lessons.roomLink({ user, studentId: params.id, lessonId: params.lessonId });
  }
}
