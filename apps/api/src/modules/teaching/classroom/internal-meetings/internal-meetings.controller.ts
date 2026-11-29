import { meetingRoomRoutes as routes, type RoomJoinResult } from '@ab/schedule';
import { Body, Controller, HttpCode, Ip, Param } from '@nestjs/common';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { InternalMeetingJoinService } from './internal-meetings.join.service';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** The link's door (no login): the token in the path is the whole credential. */
@Controller()
export class InternalMeetingsPublicController {
  constructor(private readonly joins: InternalMeetingJoinService) {}

  /** {title, state}; 404 link_invalid, 429. */
  @Route(routes.publicView)
  view(@RouteInput() { params }: In<'publicView'>, @Ip() ip: string) {
    return this.joins.view({ token: params.token, ip });
  }

  // The name stays unparsed here: the rate limit (429) and LiveKit (503) answer before it does.
  /** {name} → a guest token; 404 link_invalid, 410 meeting_ended, 429, 400, 503. */
  @Route(routes.guestJoin)
  @HttpCode(200)
  join(
    @Param('token') token: string,
    @Body() body: unknown,
    @Ip() ip: string,
  ): Promise<RoomJoinResult> {
    return this.joins.guest({ token, ip, body });
  }
}
