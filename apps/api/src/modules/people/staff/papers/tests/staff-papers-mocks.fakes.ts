// The mocks behind the papers' HTTP tests (test-only); every read answers «nothing».
import { SETTING_DEFAULTS } from '@ab/settings';
import { vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import type { PushService } from '@/common/push/push.service';
import type { SettingsService } from '@/common/settings/settings.service';
import type { StorageService } from '@/common/storage/storage.service';
import type { DriveBackupCopies } from '@/modules/platform/drive-backup';
import type {
  PaperKindsRepo,
  PaperNoticesRepo,
  StaffOpensRepo,
  StaffPapersRepo,
} from '@/modules/people/staff/papers/store';
import type { StaffKindsRepo } from '@/modules/people/staff/records';
import type { StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { answer, nobody, none, nothing } from '@/modules/people/staff/testing/answers.fakes';
import { ID, identity } from './staff-papers.rows';

const repos = () => ({
  people: {
    person: vi.fn<StaffPeopleRepo['person']>(nobody),
    ofLogin: vi.fn<StaffPeopleRepo['ofLogin']>(nobody),
  },
  rules: { all: vi.fn<StaffKindsRepo['all']>(none) },
  papers: {
    ofMember: vi.fn<StaffPapersRepo['ofMember']>(none),
    replacedOf: vi.fn<StaffPapersRepo['replacedOf']>(none),
    one: vi.fn<StaffPapersRepo['one']>(nobody),
    holdsFile: vi.fn<StaffPapersRepo['holdsFile']>(answer(false)),
    send: vi.fn<StaffPapersRepo['send']>(answer(ID.paper)),
    add: vi.fn<StaffPapersRepo['add']>(answer(ID.paper)),
    accept: vi.fn<StaffPapersRepo['accept']>(answer(true)),
    claim: vi.fn<StaffPapersRepo['claim']>(answer(true)),
    hide: vi.fn<StaffPapersRepo['hide']>(nothing),
  },
  opens: { write: vi.fn<StaffOpensRepo['write']>(nothing) },
  kinds: {
    all: vi.fn<PaperKindsRepo['all']>(none),
    insert: vi.fn<PaperKindsRepo['insert']>(answer(identity)),
    update: vi.fn<PaperKindsRepo['update']>(nobody),
  },
  notices: {
    ending: vi.fn<PaperNoticesRepo['ending']>(none),
    holders: vi.fn<PaperNoticesRepo['holders']>(none),
    told: vi.fn<PaperNoticesRepo['told']>(answer(new Set())),
  },
});

const SLOT = { bucket: 'staff-papers', token: 't', signed_url: 'https://files.test/put' };

const outside = () => ({
  storage: {
    signedUpload: vi.fn<StorageService['signedUpload']>(({ path }) =>
      Promise.resolve({ ...SLOT, path }),
    ),
    signedDownload: vi.fn<StorageService['signedDownload']>(
      answer({ url: 'https://files.test/get', expires_at: '2026-12-22T06:01:00.000Z' }),
    ),
    info: vi.fn<StorageService['info']>(answer({ size: 1000, contentType: 'application/pdf' })),
    head: vi.fn<StorageService['head']>(answer(new TextEncoder().encode('%PDF-1.7 abc'))),
    removeEverywhere: vi.fn<StorageService['removeEverywhere']>(nothing),
  },
  copies: { ofPapers: vi.fn<DriveBackupCopies['ofPapers']>(answer(new Set())) },
  push: { notifyProfiles: vi.fn<PushService['notifyProfiles']>(nothing) },
  audit: { record: vi.fn<AuditService['record']>(nothing) },
  settings: { all: vi.fn<SettingsService['all']>(answer(SETTING_DEFAULTS)) },
});

export const papersMocks = () => ({ ...repos(), ...outside() });
export type PapersMocks = ReturnType<typeof papersMocks>;
