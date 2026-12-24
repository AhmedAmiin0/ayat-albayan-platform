// HTTP test harness for the pipeline (test-only): the real controller, guards, services and
// route schemas; the repos, the follow-up timing, the ownership rule, settings and audit are mocks.
import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { AuditService } from '@/common/audit/audit.service';
import { FollowUpTiming } from '@/modules/messaging/follow-ups';
import { PipelineModule } from '@/modules/sales/pipeline';
import { PipelineRepo } from '@/modules/sales/pipeline/board';
import { DealRepo } from '@/modules/sales/pipeline/deals';
import { PipelinesRepo } from '@/modules/sales/pipeline/pipelines';
import { SalesOwnershipRule } from '@/modules/sales/sales';
import { pipelineMocks, resetMocks, type PipelineMocks } from './pipeline-mocks.fakes';

interface Switches {
  pipeline: boolean;
  inbox?: boolean;
  contacts?: boolean;
  source?: 'lead_status' | 'custom';
}

const person = (n: number, role: AuthUser['role']): AuthUser => ({
  id: `b1000000-0000-4000-8000-00000000000${n}`,
  email: null,
  role,
});
export const USERS = {
  admin: person(1, 'admin'),
  sales: person(2, 'sales'),
  teacher: person(3, 'teacher'),
  assistant: person(4, 'assistant'),
  sales2: person(5, 'sales'),
} as const;
type Token = keyof typeof USERS;

/** Every mock back to its default answer, the switches as given. */
export function fresh(m: PipelineMocks, on: Switches): void {
  resetMocks(m);
  switches(m, on);
}

/** The section switches for the next requests. */
export function switches(m: PipelineMocks, on: Switches): void {
  m.settings.all.mockResolvedValue({
    ...SETTING_DEFAULTS,
    crm_pipeline_enabled: on.pipeline,
    crm_inbox_enabled: on.inbox ?? false,
    crm_contacts_enabled: on.contacts ?? false,
    crm_pipeline_source: on.source ?? 'lead_status',
  });
}

interface CallInput {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  url: string;
  token?: Token;
  body?: object;
}

export async function pipelineApp() {
  const m = pipelineMocks();
  const keys = new Map<string, readonly Permission[]>();
  const resolve = async (u: AuthUser) => keys.get(u.id) ?? systemResolver(u);
  const verify = async (token: string): Promise<AuthUser> => {
    const found = Object.entries(USERS).find(([name]) => name === token);
    if (!found) throw new Error('bad token');
    return found[1];
  };
  const mod = await Test.createTestingModule({ imports: [featureRoot(PipelineModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(resolve)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(SettingsService)
    .useValue(m.settings)
    .overrideProvider(PipelineRepo)
    .useValue(m.repo)
    .overrideProvider(DealRepo)
    .useValue(m.deals)
    .overrideProvider(PipelinesRepo)
    .useValue(m.pipelines)
    .overrideProvider(AuditService)
    .useValue(m.audit)
    .overrideProvider(FollowUpTiming)
    .useValue(m.timing)
    .overrideProvider(SalesOwnershipRule)
    .useValue(m.ownership)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = (input: CallInput) =>
    app.inject({
      method: input.method,
      url: input.url,
      payload: input.body,
      headers: { authorization: `Bearer ${input.token ?? 'admin'}` },
    });
  return { ...m, app, call, keys };
}
export type PipelineApp = Awaited<ReturnType<typeof pipelineApp>>;
