import type { RouteResult } from '@ab/core';
import { assetStatementsOf } from '@ab/shared';
import { Controller, Header } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { appLinksRoutes as routes } from './app-links.routes';

/** The api host's Digital Asset Links: the staff app opens its /join/ links (docs/72 Part 6). */
@Controller()
export class AppLinksController {
  /** JSON straight from the api, never a redirect: Android's verifier follows none. */
  @Route(routes.assetLinks)
  @Header('Cache-Control', 'public, max-age=300')
  serve(): RouteResult<typeof routes.assetLinks> {
    return assetStatementsOf('api.ayatalbayan.com');
  }
}
