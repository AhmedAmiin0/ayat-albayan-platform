import {
  channelTeacherRoutes,
  type ChannelMessageView,
  type ChannelPage,
  type TeacherChannelRow,
} from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ChannelAccess } from '@/modules/teaching/student-channels/channel-access';
import { ChannelService } from '@/modules/teaching/student-channels/channel.service';
import { TeacherChannelList } from '@/modules/teaching/student-channels/teacher-channel-list.service';

type Teacher<K extends keyof typeof channelTeacherRoutes> = RouteInputOf<
  (typeof channelTeacherRoutes)[K]
>;

/** The teacher's channels with the families of their current students (docs/31 §2). */
@ApiBearerAuth()
@Controller()
export class TeacherChannelsController {
  constructor(
    private readonly access: ChannelAccess,
    private readonly channels: ChannelService,
    private readonly list: TeacherChannelList,
  ) {}

  @Route(channelTeacherRoutes.list)
  mine(@CurrentUser() user: AuthUser): Promise<TeacherChannelRow[]> {
    return this.list.list(user);
  }

  /** 404 student_not_found when the student is not (or no longer) one of mine. */
  @Route(channelTeacherRoutes.page)
  async messages(
    @RouteInput() { params, query }: Teacher<'page'>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelPage> {
    return this.channels.page(await this.access.teacher(user, params.studentId), query.before);
  }

  @Route(channelTeacherRoutes.post)
  async post(
    @RouteInput() { params, body }: Teacher<'post'>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelMessageView> {
    return this.channels.post(await this.access.teacher(user, params.studentId), body);
  }

  @Route(channelTeacherRoutes.read)
  @HttpCode(204)
  async read(@RouteInput() { params, body }: Teacher<'read'>, @CurrentUser() user: AuthUser) {
    await this.channels.read(await this.access.teacher(user, params.studentId), body.at);
  }
}
