import { roomEventRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode, Ip, Logger } from '@nestjs/common';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';

type Input = RouteInputOf<typeof routes.report>;

/**
 * A room page's trace (R-NFR-07): why a join or its sound failed, as one log line of ids and
 * codes (the schema refuses free text); nothing is stored. The public join limit, in buckets of
 * its own, so tracing never spends a family's join budget. 204; 429 when hammered.
 */
@Controller()
export class RoomEventsController {
  private readonly log = new Logger('RoomEvents');
  private readonly limit = new PublicJoinLimit();

  @Route(routes.report)
  @HttpCode(204)
  report(@RouteInput() { body }: Input, @Ip() ip: string): void {
    this.limit.assert({ ip, token: body.room });
    this.log.log(`room_event ${JSON.stringify(body)}`);
  }
}
