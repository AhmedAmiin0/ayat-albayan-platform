import { shortLinkGateRoutes as routes } from '@ab/shared';
import { Controller, Header, HttpCode, Inject, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser, SignedIn } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route } from '@/common/http/route';
import { gateInput } from './gate.input';
import { GateLimit } from './gate.limit';
import { GateService } from './gate.service';
import type { In, Out } from './gate.types';

/** POST /public/short-links/:code/open with the caller's JWT: the visit by profile. */
@ApiBearerAuth()
@SignedIn()
@UseGuards(GateLimit)
@Controller()
export class GateSignedInController {
  constructor(@Inject(GateService) private readonly gate: GateService) {}

  @Route(routes.open)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  open(@gateInput() { params }: In<'open'>, @CurrentUser() user: AuthUser): Out<'open'> {
    return this.gate.openAs(params.code, user.id);
  }
}
