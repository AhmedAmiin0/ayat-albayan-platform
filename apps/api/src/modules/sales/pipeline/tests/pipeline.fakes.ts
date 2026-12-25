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
