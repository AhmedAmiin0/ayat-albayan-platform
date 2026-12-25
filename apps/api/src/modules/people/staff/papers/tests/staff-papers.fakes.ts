// HTTP test harness for the papers (test-only, excluded from the build by *.fakes.ts): the module
// of the papers over mocked repos, store and push.
import type { Type } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { PushService } from '@/common/push/push.service';
import { SettingsService } from '@/common/settings/settings.service';
import { StorageService } from '@/common/storage/storage.service';
import { StaffPapersModule } from '@/modules/people/staff/papers';
import {
  PaperKindsRepo,
  PaperNoticesRepo,
  StaffOpensRepo,
  StaffPapersRepo,
} from '@/modules/people/staff/papers/store';
import { StaffKindsRepo } from '@/modules/people/staff/records';
import { StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { staffHttp } from '@/modules/people/staff/testing/staff-http.fakes';
import { DriveBackupCopies } from '@/modules/platform/drive-copies';
import { papersMocks, type PapersMocks } from './staff-papers-mocks.fakes';
import {
  contractKind,
  ID,
  identity,
  paperRow,
  person,
  residence,
  ruleOf,
} from './staff-papers.rows';

const PROVIDERS: readonly (readonly [Type, keyof PapersMocks])[] = [
  [StaffPeopleRepo, 'people'],
  [StaffKindsRepo, 'rules'],
  [StaffPapersRepo, 'papers'],
  [StaffOpensRepo, 'opens'],
  [PaperKindsRepo, 'kinds'],
  [PaperNoticesRepo, 'notices'],
  [StorageService, 'storage'],
  [DriveBackupCopies, 'copies'],
  [PushService, 'push'],
  [AuditService, 'audit'],
  [SettingsService, 'settings'],
];

/** Two people on file, `member` with the login of `person`; `member` has one paper. */
function fill(m: PapersMocks): void {
  const people = [person(), person({ id: ID.other, profile_id: null, name: 'سلمى تجربة' })];
  m.people.person.mockImplementation(async (id) => people.find((row) => row.id === id) ?? null);
  m.people.ofLogin.mockImplementation(async (login) => (login === ID.login ? person() : null));
  m.rules.all.mockResolvedValue([contractKind, identity, residence].map(ruleOf));
  m.papers.ofMember.mockResolvedValue([paperRow()]);
  m.papers.one.mockImplementation(async ({ memberId, id }) =>
    memberId === ID.member && id === ID.paper ? paperRow() : null,
  );
}

export async function papersApp() {
  const mocks = papersMocks();
  const http = await staffHttp({ module: StaffPapersModule, mocks, providers: PROVIDERS });
  /** The part on or off, no key for `person`, and every mock back to the two people. */
  const reset = (on = true): void => {
    http.reset(on);
    fill(mocks);
  };
  return { ...mocks, ...http, reset };
}
export type PapersApp = Awaited<ReturnType<typeof papersApp>>;
