import {
  type AgoraPeople,
  agoraRoomRoutes as routes,
  type AgoraScreenGrant,
  type AgoraToken,
} from '@ab/schedule';
import { Controller, HttpCode, Ip } from '@nestjs/common';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AgoraRoomService } from './agora-room.service';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** No login: the pass of the join, in the body, is the proof (docs/82 §2). */
@Controller()
export class AgoraRoomController {
  constructor(private readonly room: AgoraRoomService) {}

  @Route(routes.people)
  @HttpCode(200)
  people(@RouteInput() { body }: In<'people'>, @Ip() ip: string): Promise<AgoraPeople> {
    return this.room.people({ ...body, ip }, new Date());
  }

  @Route(routes.token)
  @HttpCode(200)
  token(@RouteInput() { body }: In<'token'>, @Ip() ip: string): Promise<AgoraToken> {
    return this.room.token({ ...body, ip }, new Date());
  }

  @Route(routes.screen)
  @HttpCode(200)
  screen(@RouteInput() { body }: In<'screen'>, @Ip() ip: string): Promise<AgoraScreenGrant> {
    return this.room.screen({ ...body, ip }, new Date());
  }
}
