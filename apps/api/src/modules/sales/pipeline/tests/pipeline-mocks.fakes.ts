// The mocks of the pipeline harness (test-only): the three repos, the follow-up timing, the
// ownership rule, the settings store and the audit log.
import { SETTING_DEFAULTS } from '@ab/settings';
import { vi } from 'vitest';
import type { FollowUpWindow } from '@/modules/messaging/follow-ups';
import type {
  PipelineCardRow,
  PipelineCardsAsk,
  PipelineTrialRow,
} from '@/modules/sales/pipeline/board';
import type {
  DealCardRow,
  DealCardsAsk,
  DealContactRow,
  DealOfChatRow,
  DealOutcomeRow,
} from '@/modules/sales/pipeline/deals';
import type { PipelineListRow } from '@/modules/sales/pipeline/pipelines';

type People = { id: string; full_name: string }[];
const outcome = (text: string): DealOutcomeRow => ({
  outcome: text,
  deal_id: null,
  stage_id: null,
});

const dealMocks = () => ({
  cards: vi.fn(async (_ask: DealCardsAsk): Promise<DealCardRow[]> => []),
  ofChat: vi.fn(async (_viewer: string, _chat: string): Promise<DealOfChatRow[]> => []),
  contacts: vi.fn(async (_viewer: string, _q: string): Promise<DealContactRow[]> => []),
  create: vi.fn(async (_ask: object): Promise<DealOutcomeRow> => outcome('forbidden')),
  move: vi.fn(async (_ask: object): Promise<DealOutcomeRow> => outcome('forbidden')),
  update: vi.fn(async (_ask: object): Promise<DealOutcomeRow> => outcome('forbidden')),
});

const listMocks = () => ({
  list: vi.fn(async (_viewer: string): Promise<PipelineListRow[]> => []),
  usable: vi.fn(async (): Promise<number> => 0),
  savePipeline: vi.fn(async (_ask: object): Promise<string | null> => null),
  saveStage: vi.fn(async (_ask: object): Promise<string | null> => null),
  shiftPipeline: vi.fn(async (_ask: object): Promise<string | null> => null),
  shiftStage: vi.fn(async (_ask: object): Promise<string | null> => null),
  archivePipeline: vi.fn(async (_ask: object): Promise<string> => 'forbidden'),
  archiveStage: vi.fn(async (_ask: object): Promise<string> => 'forbidden'),
});

export const pipelineMocks = () => ({
  repo: {
    cards: vi.fn(async (_ask: PipelineCardsAsk): Promise<PipelineCardRow[]> => []),
    trials: vi.fn(async (): Promise<PipelineTrialRow[]> => []),
    move: vi.fn(async (): Promise<string | null> => null),
    staff: vi.fn(async (): Promise<People> => []),
    names: vi.fn(async (): Promise<People> => []),
  },
  deals: dealMocks(),
  pipelines: listMocks(),
  timing: { read: vi.fn(async (): Promise<FollowUpWindow | null> => null) },
  ownership: { enforced: vi.fn(async () => false) },
  settings: {
    all: vi.fn((): Promise<Record<string, unknown>> => Promise.resolve(SETTING_DEFAULTS)),
    write: vi.fn(async (_values: object, _actor: string): Promise<void> => undefined),
  },
  audit: { record: vi.fn(async (_entry: object): Promise<void> => undefined) },
});
export type PipelineMocks = ReturnType<typeof pipelineMocks>;

/** Every mock back to its default answer. */
export function resetMocks(m: PipelineMocks): void {
  vi.clearAllMocks();
  m.repo.cards.mockResolvedValue([]);
  m.repo.trials.mockResolvedValue([]);
  m.repo.move.mockResolvedValue(null);
  m.repo.staff.mockResolvedValue([]);
  m.repo.names.mockResolvedValue([]);
  m.timing.read.mockResolvedValue(null);
  m.ownership.enforced.mockResolvedValue(false);
  Object.assign(m.deals, dealMocks());
  Object.assign(m.pipelines, listMocks());
}
