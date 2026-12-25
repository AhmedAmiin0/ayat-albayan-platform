import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/people/staff';
import { LessonStoreModule } from '@/modules/teaching/lessons/store';
import { AutoHeldCorrection } from './auto-held-correction';
import { AutoHeldJob } from './auto-held.job';
import { AutoHeldRepo } from './auto-held.repo';
import { AutoHeldService } from './auto-held.service';
import { LeaveAutoHeldRepo } from './leave-auto-held.repo';
import { OutcomeCorrection } from './outcome-correction';
import { OutcomeSettleService } from './outcome-settle.service';

@Module({
  imports: [LessonStoreModule, HrGateModule],
  providers: [
    { provide: AutoHeldRepo, useClass: LeaveAutoHeldRepo },
    ...[AutoHeldCorrection, AutoHeldJob, AutoHeldService],
    ...[OutcomeSettleService, OutcomeCorrection],
  ],
  exports: [AutoHeldCorrection, OutcomeCorrection],
})
export class LessonAutoHeldModule {}
