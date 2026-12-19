import { publicLessonRingRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode, Inject, Ip } from '@nestjs/common';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { LessonRingEnder } from './ending/lesson-ring.ender';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';

type Input = RouteInputOf<typeof routes.decline>;

/**
 * The call screen of a phone with no session (docs/79 §5): the ring's single-use token is the
 * whole credential. 204 once; 410 ring_ended for a used, wrong or ended token alike; 429 when
 * hammered (the classroom's public limit, keyed by the ring). Nothing about the lesson is answered.
 */
@Controller()
export class LessonRingPublicController {
  constructor(
    @Inject(PublicJoinLimit) private readonly limit: PublicJoinLimit,
    @Inject(LessonRingEnder) private readonly ender: LessonRingEnder,
  ) {}

  @Route(routes.decline)
  @HttpCode(204)
  async decline(@RouteInput() { params, body }: Input, @Ip() ip: string): Promise<void> {
    this.limit.assert({ ip, token: params.id });
    await this.ender.byToken({ id: params.id, token: body.token, state: 'declined' });
  }

  @Route(routes.answer)
  @HttpCode(204)
  async answer(@RouteInput() { params, body }: Input, @Ip() ip: string): Promise<void> {
    this.limit.assert({ ip, token: params.id });
    await this.ender.byToken({ id: params.id, token: body.token, state: 'answered' });
  }
}
