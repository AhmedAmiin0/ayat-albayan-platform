import { Module } from '@nestjs/common';
import { StaffAccessModule } from '@/modules/people/staff';
import { HrGateModule } from '@/modules/platform/hr-gate';
import { AvailabilityController } from './availability/availability.controller';
import { AvailabilityRepo } from './availability/availability.repo';
import { AvailabilityQuery } from './availability/availability.query';
import { DaysOffBell, DaysOffBellRepo } from './availability/days-off-bell';
import { TimeOffReasons } from './availability/reasons';
import { GirlsWithManRepo, TeacherFit, TeacherFitRepo, TeacherFitSettings } from './fit';
import { TeacherEditRules } from './teacher-edit-rules';
import { TeachersController } from './teachers.controller';
import { TeacherUsernames } from './teacher-username';
import { TeachersRepo } from './teachers.repo';
import { TeachersSettings } from './teachers.settings';

/** Teachers, weekly availability, time-off, free-slot query. R-TCH-01, R-TCH-02. */
@Module({
  imports: [HrGateModule, StaffAccessModule],
  controllers: [TeachersController, AvailabilityController],
  providers: [
    TeachersSettings,
    TeachersRepo,
    TeacherUsernames,
    TeacherEditRules,
    AvailabilityRepo,
    AvailabilityQuery,
    TimeOffReasons,
    DaysOffBell,
    DaysOffBellRepo,
    GirlsWithManRepo,
    TeacherFit,
    TeacherFitRepo,
    TeacherFitSettings,
  ],
  exports: [AvailabilityRepo, AvailabilityQuery, TeacherFit, TeachersRepo, TimeOffReasons],
})
export class TeachersModule {}
