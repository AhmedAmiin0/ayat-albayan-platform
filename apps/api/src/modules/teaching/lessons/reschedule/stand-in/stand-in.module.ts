import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/people/staff';
import { TeachersModule } from '@/modules/people/teachers';
import { AskedLessonsRepo } from './asked';
import { StandInRule } from './rule';

/** Another teacher for one lesson while its own is away (docs/81 §5). */
@Module({
  imports: [HrGateModule, TeachersModule],
  providers: [AskedLessonsRepo, StandInRule],
  exports: [StandInRule],
})
export class StandInModule {}
