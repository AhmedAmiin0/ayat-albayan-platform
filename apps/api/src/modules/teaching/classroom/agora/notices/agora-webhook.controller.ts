import { Controller, HttpCode, Req } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { ZodHeaders } from '@/common/http/zod-inputs';
import { agoraHeadersSchema } from './agora-notice.schemas';
import type { AgoraHeaders, AgoraWebhookAnswer } from './agora-notice.types';
import { agoraWebhookRoutes as routes } from './agora-webhook.routes';
import { AgoraWebhookService } from './agora-webhook.service';

/** main.ts boots with rawBody: true, so the signed bytes are on req.rawBody beside the JSON. */
interface RawRequest {
  rawBody?: Buffer;
  body: unknown;
}

/** Public: authenticated by Agora's signature (AgoraWebhookService). */
@Controller()
export class AgoraWebhookController {
  constructor(private readonly webhook: AgoraWebhookService) {}

  @Route(routes.receive)
  @HttpCode(200)
  receive(
    @Req() { rawBody, body }: RawRequest,
    @ZodHeaders(agoraHeadersSchema) headers: AgoraHeaders,
  ): Promise<AgoraWebhookAnswer> {
    const signature = headers['agora-signature-v2'];
    return this.webhook.receive({ rawBody, body, signature }, new Date());
  }
}
