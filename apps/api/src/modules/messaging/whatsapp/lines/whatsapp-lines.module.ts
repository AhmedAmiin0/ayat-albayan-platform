import { Module } from '@nestjs/common';
import { RulesLineHealth } from '@/modules/messaging/notification-rules';
import { NumbersModule } from '@/modules/messaging/numbers';
import { LineHealthRepo } from './line-health.repo';
import { LineHealthStore } from './line-health.store';
import { LinesCheck } from './lines.check';
import { LinesController } from './lines.controller';

/** The line check; LineHealthStore backs the notification rules' line health port. */
@Module({
  imports: [NumbersModule],
  controllers: [LinesController],
  providers: [
    LinesCheck,
    LineHealthRepo,
    LineHealthStore,
    { provide: RulesLineHealth, useExisting: LineHealthStore },
  ],
  exports: [LineHealthStore, RulesLineHealth],
})
export class WhatsappLinesModule {}
