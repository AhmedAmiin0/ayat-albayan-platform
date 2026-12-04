import { defineRoute } from '@ab/core';
import { Controller } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { one } from '@/route-map/tests/fixtures/probe-routes';

@Controller()
export class OneItemList {
  @Route(defineRoute({ ...one, permissions: ['students.read'] }))
  handle() {
    return { ok: true };
  }
}
