import { Controller } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { two } from '@/route-map/tests/fixtures/probe-routes';

@Controller()
export class TwoItemList {
  @Route(two)
  handle() {
    return { ok: true };
  }
}
