import { Controller } from '@nestjs/common';
import { SignedIn } from '@/common/auth/decorators';
import { Route } from '@/common/http/route';
import { open } from '@/route-map/tests/fixtures/probe-routes';

@Controller()
export class RoutePublicSignedIn {
  @Route(open)
  @SignedIn()
  handle() {
    return { ok: true };
  }
}
