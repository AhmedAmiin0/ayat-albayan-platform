import { Controller } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { open } from '@/route-map/tests/fixtures/probe-routes';

@Controller()
export class RoutePublic {
  @Route(open)
  handle() {
    return { ok: true };
  }
}
