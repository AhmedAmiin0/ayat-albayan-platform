import { lenientString } from '@ab/shared';
import {
  translationKeysPageSchema,
  translationOverridesSchema,
  translationRoutes as routes,
  type TranslationKeysPage,
  type TranslationOverrides,
} from '@ab/i18n';
import { Controller, HttpCode, Res } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { asResponse } from '@/common/http/returns';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ZodHeader } from '@/common/http/zod-inputs';
import { TranslationsService } from './translations.service';

/** The bit of the Fastify reply used here (no direct `fastify` dependency). */
interface CacheReply {
  header(name: string, value: string): unknown;
  status(code: number): unknown;
}

/**
 * Dynamic translations. The overrides map is public UI copy (the login page
 * needs it before sign-in), cached 60 s and revalidated by ETag; the editor routes are admin only.
 * Writes are recorded by the global ActivityInterceptor ('/i18n/:locale/:key').
 */
@Controller()
export class TranslationsController {
  constructor(private readonly translations: TranslationsService) {}

  @Route(routes.overrides)
  overrides(
    @RouteInput() { params }: RouteInputOf<typeof routes.overrides>,
    @ZodHeader('if-none-match', lenientString) ifNoneMatch: string | undefined,
    @Res({ passthrough: true }) reply: CacheReply,
  ): TranslationOverrides | undefined {
    const snap = this.translations.overrides(params.locale);
    reply.header('Cache-Control', 'public, max-age=60');
    reply.header('ETag', snap.etag);
    if (ifNoneMatch === snap.etag) {
      reply.status(304);
      return undefined;
    }
    return asResponse(translationOverridesSchema, snap.values);
  }

  @ApiBearerAuth()
  @Route(routes.keys)
  keys(@RouteInput() { query }: RouteInputOf<typeof routes.keys>): TranslationKeysPage {
    return asResponse(translationKeysPageSchema, this.translations.keys(query));
  }

  @ApiBearerAuth()
  @Route(routes.save)
  @HttpCode(204)
  async save(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.save>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.translations.save({ ...params, value: body.value, actorId: user.id });
  }

  @ApiBearerAuth()
  @Route(routes.restore)
  @HttpCode(204)
  async restore(@RouteInput() { params }: RouteInputOf<typeof routes.restore>): Promise<void> {
    await this.translations.restore(params.locale, params.key);
  }
}
