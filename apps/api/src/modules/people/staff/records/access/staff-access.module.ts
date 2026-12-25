import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/people/staff/gate';
import {
  StaffContractsRepo,
  StaffDepartmentsRepo,
  StaffImportRepo,
  StaffKindsRepo,
  StaffMembersRepo,
  StaffOpenWorkRepo,
  StaffPeopleRepo,
} from '@/modules/people/staff/records/store';
import { StaffAccess } from './staff-access';
import { StaffClock } from './staff-clock.settings';
import { StaffJournal } from './staff-journal';

const REPOS = [
  ...[StaffPeopleRepo, StaffMembersRepo, StaffContractsRepo, StaffKindsRepo],
  ...[StaffImportRepo, StaffOpenWorkRepo, StaffDepartmentsRepo],
];

/** What every module of the staff file injects: the gate, the access rule, the clock, the repos. */
@Module({
  imports: [HrGateModule],
  providers: [...REPOS, StaffAccess, StaffClock, StaffJournal],
  exports: [...REPOS, StaffAccess, StaffClock, StaffJournal, HrGateModule],
})
export class StaffAccessModule {}
