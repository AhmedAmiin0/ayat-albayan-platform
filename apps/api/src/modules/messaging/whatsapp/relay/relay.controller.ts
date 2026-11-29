import { Controller, HttpCode, UseGuards } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { ZodBody, ZodHeaders } from '@/common/http/zod-inputs';
import { invalidRequest } from './relay.errors';
import { RelayLimit } from './relay.limit';
import { relayRoutes as routes } from './relay.routes';
import {
  relayBodySchema,
  relayHeadersSchema,
  type RelayBody,
  type RelayHeaders,
} from './relay.schema';
import { RelayService, type RelaySent } from './relay.service';

const ME = {
  account: { name: 'Ayat Al-Bayan platform relay' },
  key: { scopes: ['messages:send'] },
};

/**
 * The CRM-compatible relay for the old Apps Script (docs/19 «script relay»). Public like
 * /webhooks/* (no user JWT): authenticated by the notifications line's own CRM API key as a
 * Bearer. Never gated by automatic messages: the script decides what to send.
 */
@UseGuards(RelayLimit)
@Controller()
export class RelayController {
  constructor(private readonly relay: RelayService) {}

  @Route(routes.me)
  async me(@ZodHeaders(relayHeadersSchema) headers: RelayHeaders): Promise<{ data: typeof ME }> {
    await this.relay.authorize(headers.authorization);
    return { data: ME };
  }

  @Route(routes.send)
  @HttpCode(201)
  async send(
    @ZodBody(relayBodySchema) parsed: RelayBody,
    @ZodHeaders(relayHeadersSchema) headers: RelayHeaders,
  ): Promise<{ data: RelaySent }> {
    const line = await this.relay.authorize(headers.authorization);
    if (!parsed.success) throw invalidRequest(parsed.error.issues);
    return { data: await this.relay.send(line, parsed.data) };
  }
}
