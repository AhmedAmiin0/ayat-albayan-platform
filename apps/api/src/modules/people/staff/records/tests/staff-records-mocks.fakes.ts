// The repo mocks of the staff file for the HTTP tests (test-only); every read answers «nothing».
import { SETTING_DEFAULTS } from '@ab/settings';
import { vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import type { SettingsService } from '@/common/settings/settings.service';
import type { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import type {
  StaffContractsRepo,
  StaffDepartmentsRepo,
  StaffImportRepo,
  StaffKindsRepo,
  StaffMembersRepo,
  StaffOpenWorkRepo,
  StaffPeopleRepo,
} from '@/modules/people/staff/records/store';
import { answer, nobody, none, nothing } from '@/modules/people/staff/testing/answers.fakes';
import { contractRow } from './staff-records.rows';

const noPhotos = answer(new Map<string, string>());

const readRepos = () => ({
  people: {
    person: vi.fn<StaffPeopleRepo['person']>(nobody),
    ofLogin: vi.fn<StaffPeopleRepo['ofLogin']>(nobody),
    hasTeacher: vi.fn<StaffPeopleRepo['hasTeacher']>(answer(false)),
    named: vi.fn<StaffPeopleRepo['named']>(none),
    page: vi.fn<StaffPeopleRepo['page']>(none),
    counts: vi.fn<StaffPeopleRepo['counts']>(answer({ working: 0, away_today: 0 })),
    facts: vi.fn<StaffPeopleRepo['facts']>(none),
  },
  kinds: { all: vi.fn<StaffKindsRepo['all']>(none) },
  openWork: { count: vi.fn<StaffOpenWorkRepo['count']>(answer(0)) },
});

const writeRepos = () => ({
  members: {
    linkProblem: vi.fn<StaffMembersRepo['linkProblem']>(nobody),
    insert: vi.fn<StaffMembersRepo['insert']>(answer('')),
    update: vi.fn<StaffMembersRepo['update']>(answer(true)),
    remove: vi.fn<StaffMembersRepo['remove']>(nothing),
    end: vi.fn<StaffMembersRepo['end']>(answer(true)),
    undoEnd: vi.fn<StaffMembersRepo['undoEnd']>(answer(true)),
  },
  contracts: {
    ofMember: vi.fn<StaffContractsRepo['ofMember']>(none),
    one: vi.fn<StaffContractsRepo['one']>(nobody),
    insert: vi.fn<StaffContractsRepo['insert']>(answer(contractRow())),
    update: vi.fn<StaffContractsRepo['update']>(nobody),
  },
  departments: {
    all: vi.fn<StaffDepartmentsRepo['all']>(answer({ items: [], without: 0 })),
    ledBy: vi.fn<StaffDepartmentsRepo['ledBy']>(none),
    insert: vi.fn<StaffDepartmentsRepo['insert']>(answer('')),
    update: vi.fn<StaffDepartmentsRepo['update']>(answer(true)),
  },
  imports: {
    candidates: vi.fn<StaffImportRepo['candidates']>(none),
    withoutAccount: vi.fn<StaffImportRepo['withoutAccount']>(none),
    add: vi.fn<StaffImportRepo['add']>(answer({ added: [], skipped: [] })),
  },
});

const shared = () => ({
  photos: {
    ofTeachers: vi.fn<StaffPhotos['ofTeachers']>(noPhotos),
    ofProfiles: vi.fn<StaffPhotos['ofProfiles']>(noPhotos),
  },
  audit: { record: vi.fn<AuditService['record']>(nothing) },
  settings: { all: vi.fn<SettingsService['all']>(answer(SETTING_DEFAULTS)) },
});

export const staffMocks = () => ({ ...readRepos(), ...writeRepos(), ...shared() });
export type StaffMocks = ReturnType<typeof staffMocks>;
