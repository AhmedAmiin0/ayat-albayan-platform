import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/platform/hr-gate';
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
import { StaffLoginRule } from './staff-login-rule';

const REPOS = [
  ...[StaffPeopleRepo, StaffMembersRepo, StaffContractsRepo, StaffKindsRepo],
  ...[StaffImportRepo, StaffOpenWorkRepo, StaffDepartmentsRepo],
];

const RULES = [StaffAccess, StaffLoginRule, StaffClock, StaffJournal];

/** What every module of the staff file injects: the gate, the rules, the clock, the repos. */
@Module({
  imports: [HrGateModule],
  providers: [...REPOS, ...RULES],
  exports: [...REPOS, ...RULES, HrGateModule],
})
export class StaffAccessModule {}
