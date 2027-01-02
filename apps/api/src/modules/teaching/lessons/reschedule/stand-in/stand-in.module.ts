import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/platform/hr-gate';
import { TeachersModule } from '@/modules/people/teachers';
import { LessonStoreModule } from '@/modules/teaching/lessons/store';
import { SchedulingModule } from '@/modules/teaching/scheduling';
import { AskedLessonsRepo } from './asked';
import { CoverLists, KeepAndTell, KeepInLeave, LeavesRepo, StandInLeaves } from './leaves';
import { StandInRule } from './rule';
import { StandInController } from './stand-in.controller';
import { StandInCandidates, StandInLoads, StandInOptions, StandInTeachersRepo } from './teachers';
import { TouchedLessons, TouchedLessonsRepo } from './touched';
import { TouchedLessonsController } from './touched-lessons.controller';

/** Another teacher for one lesson while its own is away (docs/83 §5). */
@Module({
  imports: [HrGateModule, LessonStoreModule, SchedulingModule, TeachersModule],
  controllers: [StandInController, TouchedLessonsController],
  providers: [
    ...[AskedLessonsRepo, StandInRule],
    ...[StandInTeachersRepo, StandInLoads, StandInCandidates, StandInOptions],
    ...[LeavesRepo, StandInLeaves, CoverLists],
    { provide: KeepInLeave, useClass: KeepAndTell },
    ...[TouchedLessonsRepo, TouchedLessons],
  ],
  exports: [StandInRule],
})
export class StandInModule {}
