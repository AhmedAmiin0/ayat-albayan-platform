import { channelMonitorRoutes, channelSalesRoutes, type ChannelPage } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ChannelAccess } from '@/modules/teaching/student-channels/channel-access';
import { ChannelService } from '@/modules/teaching/student-channels/channel.service';

/**
 * The staff pages (docs/31 §2): the monitor's read-only view of any student's channel (no send or
 * read route), and the page of the one assistant in the chat's seat, who writes through
 * SalesChannelController.
 */
@ApiBearerAuth()
@Controller()
export class MonitorChannelController {
  constructor(
    private readonly access: ChannelAccess,
    private readonly channels: ChannelService,
  ) {}

  @Route(channelMonitorRoutes.page)
  async messages(
    @RouteInput() { params, query }: RouteInputOf<typeof channelMonitorRoutes.page>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelPage> {
    return this.channels.page(await this.access.monitor(user, params.id), query.before);
  }

  @Route(channelSalesRoutes.page)
  async salesMessages(
    @RouteInput() { params, query }: RouteInputOf<typeof channelSalesRoutes.page>,
    @CurrentUser() user: AuthUser,
  ): Promise<ChannelPage> {
    return this.channels.page(await this.access.assistant(user, params.id), query.before);
  }
}
