import {
  Controller,
  ForbiddenException,
  HttpCode,
  Inject,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { Route } from '@/common/http/route';
import { verifyChallenge, verifySignature } from './parse/webhook.signature';
import { hubQuerySchema, metaHeadersSchema } from './webhook-inputs.schemas';
import { RESPONSE_BUDGET_MS, WebhookService, within } from './webhook.service';
import type { WebhookConfig } from '@/modules/messaging/webhook/shared/webhook.types';
import { webhookRoutes as routes } from '@/modules/messaging/webhook/shared';
import { WEBHOOK_CONFIG } from '@/modules/messaging/webhook/shared/webhook.config';

/** The bits of the Fastify request / reply used here (no direct `fastify` dependency). */
interface RawRequest {
  /** Set by NestFactory.create(…, { rawBody: true }) in main.ts. */
  rawBody?: Buffer;
  body: unknown;
  headers: unknown;
}
interface TypedReply {
  type(contentType: string): unknown;
}

/**
 * Meta WhatsApp Cloud API webhook (R-MSG-04, R-MSG-05, R-LEAD-01, R-SCH-03; docs/12 §3.5).
 * Public: authenticated by the verify token (GET) and the X-Hub-Signature-256 HMAC (POST).
 */
@Controller()
export class WebhookController {
  constructor(
    @Inject(WEBHOOK_CONFIG) private readonly config: WebhookConfig,
    private readonly webhook: WebhookService,
  ) {}

  /** Subscribe handshake: echo hub.challenge as plain text when the verify token matches. */
  @Route(routes.metaChallenge)
  challenge(@Req() req: { query: unknown }, @Res({ passthrough: true }) reply: TypedReply): string {
    const q = hubQuerySchema.parse(req.query);
    const query = {
      mode: q['hub.mode'],
      token: q['hub.verify_token'],
      challenge: q['hub.challenge'],
    };
    const challenge = verifyChallenge(query, this.config.verifyToken);
    if (challenge === null) throw new ForbiddenException();
    reply.type('text/plain');
    return challenge;
  }

  /**
   * Signed events: 401 (nothing stored) unless the HMAC over the raw bytes matches. 500 when an
   * item failed within the budget (WebhookService.handle), so Meta re-sends instead of losing it.
   */
  @Route(routes.meta)
  @HttpCode(200)
  async receive(@Req() req: RawRequest): Promise<void> {
    const signature = metaHeadersSchema.parse(req.headers)['x-hub-signature-256'];
    if (
      !verifySignature({ rawBody: req.rawBody, header: signature, secrets: this.config.appSecrets })
    ) {
      throw new UnauthorizedException();
    }
    await within(this.webhook.handle(req.body), RESPONSE_BUDGET_MS);
  }
}
