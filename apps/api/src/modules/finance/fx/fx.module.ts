import { Module } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { FX_FETCHER, OpenErApiFetcher, type FxFetcher } from './fx.fetcher';
import { FxRepo } from './fx.repo';
import { FxService } from './fx.service';
import { FxSettings } from './fx.settings';

/**
 * SAR→X exchange rates for USD quotes (docs/08 §4). No route: pricing (and Phase 3) inject
 * FxService.
 */
@Module({
  providers: [
    FxSettings,
    FxService,
    FxRepo,
    // FX_API_URL is read per fetch so the admin can change it in integrations without a restart.
    {
      provide: FX_FETCHER,
      useFactory: (): FxFetcher => ({
        latest: () => new OpenErApiFetcher(loadEnv().FX_API_URL).latest(),
      }),
    },
  ],
  exports: [FxService],
})
export class FxModule {}
