import { Module } from '@nestjs/common';
import { HrConfigController } from './hr-config.controller';
import { HrConfigService } from './hr-config.service';
import { HrConfigSettings } from './hr-config.settings';

/** The /hr/settings routes, never gated: the module is turned on here. */
@Module({
  controllers: [HrConfigController],
  providers: [HrConfigService, HrConfigSettings],
})
export class HrConfigModule {}
