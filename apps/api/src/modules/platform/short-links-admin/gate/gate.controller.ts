import { shortLinkGateRoutes as routes } from '@ab/shared';
import { Controller, Header, HttpCode, Inject, Ip, UseGuards } from '@nestjs/common';
import { asResponse } from '@/common/http/returns';
import { Route } from '@/common/http/route';
import { gateInput } from './gate.input';
import { GateLimit } from './gate.limit';
import { GateService } from './gate.service';
import type { In, Out } from './gate.types';

/**
 * The web gate /l/<code> of a managed link (docs/19 «Gate»): the link's title and state (never the
 * target), then a signed-in open or a WhatsApp code. 404 short_link_not_found, 401 invalid_code,
 * 429 too_many_requests. Never cached.
 */
@UseGuards(GateLimit)
@Controller()
export class GatePublicController {
  constructor(@Inject(GateService) private readonly gate: GateService) {}

  @Route(routes.view)
  @Header('Cache-Control', 'no-store')
  async view(@gateInput() { params }: In<'view'>): Out<'view'> {
    return asResponse(routes.view.response, await this.gate.view(params.code));
  }

  @Route(routes.start)
  @HttpCode(202)
  async start(@gateInput() { params, body }: In<'start'>, @Ip() ip: string): Promise<void> {
    await this.gate.start({ code: params.code, phone: body.phone, ip });
  }

  @Route(routes.verify)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  verify(@gateInput() { params, body }: In<'verify'>, @Ip() ip: string): Out<'verify'> {
    return this.gate.verify({ code: params.code, phone: body.phone, otp: body.code, ip });
  }
}
