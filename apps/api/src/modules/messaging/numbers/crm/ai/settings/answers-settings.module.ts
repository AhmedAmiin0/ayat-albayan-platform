import { Module } from '@nestjs/common';
import { CrmGateModule } from '@/modules/messaging/numbers/crm/gate';
import { AnswersKey } from './answers-key';
import { AnswersSettings } from './answers.settings';
import { AnswersSettingsController } from './answers-settings.controller';
import { AnswersSettingsService } from './answers-settings.service';

@Module({
  imports: [CrmGateModule],
  controllers: [AnswersSettingsController],
  providers: [AnswersKey, AnswersSettings, AnswersSettingsService],
})
export class AnswersSettingsModule {}
