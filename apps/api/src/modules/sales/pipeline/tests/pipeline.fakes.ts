// HTTP test harness for the pipeline (test-only): the real controller, guards, services and
// route schemas; the repo, the follow-up timing, the ownership rule and the settings are mocks.
import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { FollowUpTiming, type FollowUpWindow } from '@/modules/messaging/follow-ups';
import { PipelineModule } from '@/modules/sales/pipeline';
import { PipelineRepo } from '@/modules/sales/pipeline/board';
import type {
  PipelineCardRow,
  PipelineCardsAsk,
  PipelineTrialRow,
} from '@/modules/sales/pipeline/board';
import { SalesOwnershipRule } from '@/modules/sales/sales';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
export const USERS = {
  admin: user('a0000000-0000-4000-8000-000000000001', 'admin'),
  sales: user('a0000000-0000-4000-8000-000000000002', 'sales'),
  teacher: user('a0000000-0000-4000-8000-000000000003', 'teacher'),
  assistant: user('a0000000-0000-4000-8000-000000000004', 'assistant'),
  sales2: user('a0000000-0000-4000-8000-000000000005', 'sales'),
} as const;
type Token = keyof typeof USERS;

const pipelineMocks = () => ({
  repo: {
    cards: vi.fn(async (_ask: PipelineCardsAsk): Promise<PipelineCardRow[]> => []),
    trials: vi.fn(async (): Promise<PipelineTrialRow[]> => []),
    move: vi.fn(async (): Promise<string | null> => null),
    staff: vi.fn(async () => [] as { id: string; full_name: string }[]),
    names: vi.fn(async () => [] as { id: string; full_name: string }[]),
  },
  timing: { read: vi.fn(async (): Promise<FollowUpWindow | null> => null) },
  ownership: { enforced: vi.fn(async () => false) },
  settings: { all: vi.fn((): Promise<AcademySettings> => Promise.resolve(SETTING_DEFAULTS)) },
});
type PipelineMocks = ReturnType<typeof pipelineMocks>;

/** Every mock back to its default answer, the switches as given. */
export function fresh(
  m: PipelineMocks,
  on: { pipeline: boolean; inbox?: boolean; contacts?: boolean },
): void {
  vi.clearAllMocks();
  m.repo.cards.mockResolvedValue([]);
  m.repo.trials.mockResolvedValue([]);
  m.repo.move.mockResolvedValue(null);
  m.repo.staff.mockResolvedValue([]);
  m.repo.names.mockResolvedValue([]);
  m.timing.read.mockResolvedValue(null);
  m.ownership.enforced.mockResolvedValue(false);
  switches(m, on);
}

/** The section switches for the next requests. */
export function switches(
  m: PipelineMocks,
  on: { pipeline: boolean; inbox?: boolean; contacts?: boolean },
): void {
  m.settings.all.mockResolvedValue({
    ...SETTING_DEFAULTS,
    crm_pipeline_enabled: on.pipeline,
    crm_inbox_enabled: on.inbox ?? false,
    crm_contacts_enabled: on.contacts ?? false,
  });
}

interface CallInput {
  method: 'GET' | 'POST';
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
    .overrideProvider(FollowUpTiming)
    .useValue(m.timing)
    .overrideProvider(SalesOwnershipRule)
    .useValue(m.ownership)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ token = 'admin', body, ...route }: CallInput) =>
    app.inject({
      ...route,
      headers: { authorization: `Bearer ${token}` },
      ...(body === undefined ? {} : { payload: body }),
    });
  return { ...m, app, call, keys };
}
export type PipelineApp = Awaited<ReturnType<typeof pipelineApp>>;
