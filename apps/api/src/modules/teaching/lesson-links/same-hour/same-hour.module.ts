import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/platform/hr-gate';
import { SameHourLesson } from './same-hour-lesson';
import { SameHourRepo } from './same-hour.repo';

@Module({
  imports: [HrGateModule],
  providers: [SameHourLesson, SameHourRepo],
  exports: [SameHourLesson],
})
export class SameHourModule {}
