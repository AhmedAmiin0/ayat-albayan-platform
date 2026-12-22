// HTTP test harness for the contacts (test-only, excluded from the build by *.fakes.ts): the real
// controllers, guards, services and route schemas; the repos, settings and audit are mocks.
import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import type { Type } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { THREAD_REF_SECRET } from '@/common/infra/crypto/thread-ref';
import { messagingRoot } from '@/common/infra/test-root';
import { PushService } from '@/common/push/push.service';
import { SettingsService } from '@/common/settings/settings.service';
import { ChatListsRepo } from '@/modules/messaging/chat-lists';
import { OwnNumbers } from '@/modules/messaging/numbers';
import {
  CrmContactsModule,
  registerImportBodyLimit,
} from '@/modules/messaging/numbers/crm/contacts';
import {
  CrmContactPartsRepo,
  CrmContactsRepo,
  CrmContactWritesRepo,
  CrmFieldsRepo,
  CrmImportRowsRepo,
  CrmImportsRepo,
  CrmTagsRepo,
  CrmViewsRepo,
} from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmInboxModule } from '@/modules/messaging/numbers/crm/inbox';
import { CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';
import { contactMocks, type ContactMocks } from './crm-contacts.mocks';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  sales: user('a0000000-0000-4000-8000-000000000002', 'sales'),
  teacher: user('a0000000-0000-4000-8000-000000000003', 'teacher'),
  sales2: user('a0000000-0000-4000-8000-000000000005', 'sales'),
} as const;
type Token = keyof typeof USERS;

/** The two section switches for the next requests. */
export const switches = (m: ContactMocks, on: { contacts: boolean; inbox?: boolean }): void => {
  const values = { crm_contacts_enabled: on.contacts, crm_inbox_enabled: on.inbox ?? false };
  m.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, ...values });
};

const verify = async (token: string): Promise<AuthUser> => {
  const found = Object.entries(USERS).find(([name]) => name === token);
  if (!found) throw new Error('bad token');
  return found[1];
};

const REPOS: readonly (readonly [Type, keyof ContactMocks])[] = [
  [CrmContactsRepo, 'contacts'],
  [CrmContactPartsRepo, 'parts'],
  [CrmContactWritesRepo, 'writes'],
  [CrmTagsRepo, 'tags'],
  [CrmFieldsRepo, 'fields'],
  [CrmViewsRepo, 'views'],
  [CrmImportsRepo, 'imports'],
  [CrmImportRowsRepo, 'importRows'],
  [ChatListsRepo, 'lists'],
  [CrmInboxRepo, 'inbox'],
];

interface CallInput {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  token?: Token;
  body?: object;
}

/** `withInbox`: today's gated inbox too, for the four switch combinations. */
export async function crmContactsApp(opts: { withInbox?: boolean } = {}) {
  const m = contactMocks();
  const keys = new Map<string, readonly Permission[]>();
  const resolve = async (u: AuthUser) => keys.get(u.id) ?? systemResolver(u);
  const features =
    opts.withInbox === true ? [CrmContactsModule, CrmInboxModule] : [CrmContactsModule];
  let builder = Test.createTestingModule({ imports: [messagingRoot(...features)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(resolve)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(THREAD_REF_SECRET)
    .useValue('crm-contacts-test-thread-ref-secret-01')
    .overrideProvider(SettingsService)
    .useValue(m.settings)
    .overrideProvider(AuditService)
    .useValue(m.audit)
    .overrideProvider(PushService)
    .useValue(m.push);
  for (const [token, name] of REPOS) builder = builder.overrideProvider(token).useValue(m[name]);
  const mod = await builder.compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  registerImportBodyLimit(app);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  if (opts.withInbox === true) vi.spyOn(app.get(OwnNumbers), 'phones').mockResolvedValue(new Set());
  const call = ({ token = 'admin', body, ...route }: CallInput) =>
    app.inject({
      ...route,
      headers: { authorization: `Bearer ${token}` },
      ...(body === undefined ? {} : { payload: body }),
    });
  return { ...m, app, call, keys };
}
export type CrmContactsApp = Awaited<ReturnType<typeof crmContactsApp>>;
