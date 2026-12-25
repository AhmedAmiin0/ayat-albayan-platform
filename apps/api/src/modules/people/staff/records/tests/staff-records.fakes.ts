// HTTP test harness for the staff file (test-only, excluded from the build by *.fakes.ts): the
// real controllers, guards, gate, services and route schemas over mocked repos.
import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import type { Type } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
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
import { staffMocks, type StaffMocks } from './staff-records-mocks.fakes';
import { ID } from './staff-records.rows';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
/** `person` has no key of the staff file; the rest are given theirs by `callAs`. */
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  person: user(ID.login, 'teacher'),
} as const;
type Token = keyof typeof USERS;

const verify = async (token: string): Promise<AuthUser> => {
  const found = Object.entries(USERS).find(([name]) => name === token);
  if (!found) throw new Error('bad token');
  return found[1];
};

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

export interface CallInput {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  url: string;
  token?: Token;
  body?: object;
}

export async function staffApp() {
  const m = staffMocks();
  const keys = new Map<string, readonly Permission[]>();
  const resolve = async (u: AuthUser) => keys.get(u.id) ?? systemResolver(u);
  let builder = Test.createTestingModule({ imports: [featureRoot(StaffRecordsModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(resolve)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify);
  for (const [token, name] of PROVIDERS)
    builder = builder.overrideProvider(token).useValue(m[name]);
  const app = (await builder.compile()).createNestApplication<NestFastifyApplication>(
    new FastifyAdapter(),
  );
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = async ({ token = 'admin', body, ...route }: CallInput) => {
    const headers = { authorization: `Bearer ${token}` };
    const res = await app.inject({ ...route, headers, ...(body ? { payload: body } : {}) });
    return { status: res.statusCode, body: res.body === '' ? null : res.json() };
  };
  /** The part on or off, no key for `person`, and every mock back to «nothing». */
  const reset = (on = true): void => {
    vi.clearAllMocks();
    for (const group of Object.values(m)) for (const fn of Object.values(group)) fn.mockReset();
    keys.clear();
    const switches = { hr_enabled: true, hr_staff_file_enabled: on };
    m.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, ...switches });
  };
  /** Gives `person` these keys instead of the role's own. */
  const holds = (...held: Permission[]): void => void keys.set(USERS.person.id, held);
  return { ...m, app, call, reset, holds };
}
export type StaffApp = Awaited<ReturnType<typeof staffApp>>;
