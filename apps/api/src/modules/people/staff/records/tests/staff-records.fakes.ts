// HTTP test harness for the staff file (test-only, excluded from the build by *.fakes.ts): the
// module of the records over its mocked repos.
import type { Type } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { SettingsService } from '@/common/settings/settings.service';
import { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import { StaffRecordsModule } from '@/modules/people/staff/records';
import {
  StaffContractsRepo,
  StaffDepartmentsRepo,
  StaffImportRepo,
  StaffKindsRepo,
  StaffMembersRepo,
  StaffOpenWorkRepo,
  StaffPeopleRepo,
} from '@/modules/people/staff/records/store';
import { staffHttp } from '@/modules/people/staff/testing/staff-http.fakes';
import { staffMocks, type StaffMocks } from './staff-records-mocks.fakes';

export { USERS } from '@/modules/people/staff/testing/staff-http.fakes';

const PROVIDERS: readonly (readonly [Type, keyof StaffMocks])[] = [
  [StaffPeopleRepo, 'people'],
  [StaffKindsRepo, 'kinds'],
  [StaffMembersRepo, 'members'],
  [StaffOpenWorkRepo, 'openWork'],
  [StaffContractsRepo, 'contracts'],
  [StaffDepartmentsRepo, 'departments'],
  [StaffImportRepo, 'imports'],
  [StaffPhotos, 'photos'],
  [AuditService, 'audit'],
  [SettingsService, 'settings'],
];

export async function staffApp() {
  const mocks = staffMocks();
  const http = await staffHttp({ module: StaffRecordsModule, mocks, providers: PROVIDERS });
  return { ...mocks, ...http };
}
export type StaffApp = Awaited<ReturnType<typeof staffApp>>;
