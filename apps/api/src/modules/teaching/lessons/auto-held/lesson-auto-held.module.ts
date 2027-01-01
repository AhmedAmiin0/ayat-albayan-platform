import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/platform/hr-gate';
import { SameHourModule } from '@/modules/teaching/lesson-links';
import { LessonStoreModule } from '@/modules/teaching/lessons/store';
import { AutoHeldCorrection } from './auto-held-correction';
import { AutoHeldJob } from './auto-held.job';
import { AutoHeldRepo } from './auto-held.repo';
import { AutoHeldService } from './auto-held.service';
import { LeaveAutoHeldRepo } from './leave';
import { OutcomeCorrection } from './outcome-correction';
import { OutcomeSettleService } from './outcome-settle.service';

@Module({
  imports: [LessonStoreModule, HrGateModule, SameHourModule],
  providers: [
    { provide: AutoHeldRepo, useClass: LeaveAutoHeldRepo },
    ...[AutoHeldCorrection, AutoHeldJob, AutoHeldService],
    ...[OutcomeSettleService, OutcomeCorrection],
  ],
  exports: [AutoHeldCorrection, OutcomeCorrection],
})
export class LessonAutoHeldModule {}
