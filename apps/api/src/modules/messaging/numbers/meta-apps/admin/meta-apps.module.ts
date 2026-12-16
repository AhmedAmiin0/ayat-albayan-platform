import { Module } from '@nestjs/common';
import { MetaAppsCheck, MetaGraph } from '@/modules/messaging/numbers/meta-apps/check';
import { TokenExpiry, TokenExpiryJob } from '@/modules/messaging/numbers/meta-apps/expiry';
import { NumbersModule } from '@/modules/messaging/numbers/numbers.module';
import { MetaAppsController } from './meta-apps.controller';
import { MetaAppsService } from './meta-apps.service';

/**
 * Facebook settings (docs/71 part 1): the Meta apps admin, its check and the token-expiry job. The
 * rows, the Vault secrets and the line config reload come from NumbersModule.
 */
@Module({
  imports: [NumbersModule],
  controllers: [MetaAppsController],
  providers: [MetaAppsService, MetaAppsCheck, MetaGraph, TokenExpiry, TokenExpiryJob],
})
export class MetaAppsModule {}
