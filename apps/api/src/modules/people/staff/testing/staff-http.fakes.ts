// HTTP test harness of the staff file (test-only, excluded from the build by *.fakes.ts): the real
// controllers, guards, gate, services and route schemas of one module over its mocks.
import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import type { Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { bootWith } from '@/common/auth/auth.fakes';
import { systemResolver } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import type { SettingsService } from '@/common/settings/settings.service';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
/** `person` has no key of the staff file; a test gives them theirs with `holds`. */
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  person: user('a0000000-0000-4000-8000-000000000003', 'teacher'),
  /** The login of `person` once it holds a family's role. */
  guardian: user('a0000000-0000-4000-8000-000000000003', 'guardian'),
  student: user('a0000000-0000-4000-8000-000000000003', 'student'),
} as const;

interface CallInput {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  url: string;
  token?: keyof typeof USERS;
  body?: object;
}

type MockGroup = Record<string, { mockReset: () => unknown }>;
type Mocks = Record<string, MockGroup> & { settings: { all: Mock<SettingsService['all']> } };
interface StaffHttpInput<M> {
  module: Type;
  mocks: M;
  /** Which mock stands for which provider. */
  providers: readonly (readonly [Type, keyof M])[];
}

export async function staffHttp<M extends Mocks>({ module, mocks, providers }: StaffHttpInput<M>) {
  const keys = new Map<string, readonly Permission[]>();
  const resolve = async (u: AuthUser) => keys.get(u.id) ?? systemResolver(u);
  let builder = Test.createTestingModule({ imports: [featureRoot(module)] });
  for (const [token, name] of providers)
    builder = builder.overrideProvider(token).useValue(mocks[name]);
  const app = await bootWith(builder, USERS, resolve);
  const call = async ({ token = 'admin', body, ...route }: CallInput) => {
    const headers = { authorization: `Bearer ${token}` };
    const res = await app.inject({ ...route, headers, ...(body ? { payload: body } : {}) });
    const cache = res.headers['cache-control'];
    return { status: res.statusCode, body: res.body === '' ? null : res.json(), cache };
  };
  /** The part on or off, no key for `person`, and every mock back to its first answer. */
  const reset = (on = true): void => {
    vi.clearAllMocks();
    for (const group of Object.values<MockGroup>(mocks))
      for (const fn of Object.values(group)) fn.mockReset();
    keys.clear();
    const switches = { hr_enabled: true, hr_staff_file_enabled: on };
    mocks.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, ...switches });
  };
  /** Gives `person` these keys instead of the role's own. */
  const holds = (...held: Permission[]): void => void keys.set(USERS.person.id, held);
  return { app, call, reset, holds };
}
