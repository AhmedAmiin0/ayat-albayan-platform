import type { DealBoard, DealCard, PipelinePerson, PipelinesView } from '../../../messaging';

const PIPELINE = 'd1000000-0000-4000-8000-000000000001';
const STAGES = ['d2000000-0000-4000-8000-000000000001', 'd2000000-0000-4000-8000-000000000002'];

const CARD: DealCard = {
  deal_id: 'd3000000-0000-4000-8000-000000000001',
  stage_id: STAGES[0] ?? '',
  title: 'باقة الأخوين',
  contact_id: 'd4000000-0000-4000-8000-000000000001',
  name: 'عميل تجريبي',
  phone: '+966500006599',
  owner: null,
  channel: 'whatsapp',
  last_at: '2026-12-30T07:05:00.000Z',
};

interface DealCardBuilder {
  withId: (id: string) => DealCardBuilder;
  inStage: (stage: string) => DealCardBuilder;
  titled: (title: string | null) => DealCardBuilder;
  named: (name: string | null) => DealCardBuilder;
  withPhone: (phone: string | null) => DealCardBuilder;
  ownedBy: (owner: PipelinePerson | null) => DealCardBuilder;
  noContact: () => DealCardBuilder;
  lastAt: (at: string) => DealCardBuilder;
  build: () => DealCard;
}

/** One deal of GET /crm/pipeline/custom: `aDealCard().titled('x').build()`. */
export function aDealCard(card: DealCard = CARD): DealCardBuilder {
  const next = (patch: Partial<DealCard>) => aDealCard({ ...card, ...patch });
  return {
    withId: (deal_id) => next({ deal_id }),
    inStage: (stage_id) => next({ stage_id }),
    titled: (title) => next({ title }),
    named: (name) => next({ name }),
    withPhone: (phone) => next({ phone }),
    ownedBy: (owner) => next({ owner }),
    noContact: () => next({ contact_id: null, name: null, phone: null, channel: null }),
    lastAt: (last_at) => next({ last_at }),
    build: () => card,
  };
}

const BOARD: DealBoard = {
  source: 'custom',
  pipeline: { id: PIPELINE, name: 'مسار الباقات' },
  pipelines: [{ id: PIPELINE, name: 'مسار الباقات' }],
  owner: 'all',
  owners_shown: true,
  owners: [],
  can_move: true,
  stages: STAGES.map((id, i) => ({
    id,
    name: i === 0 ? 'تواصل أول' : 'عرض السعر',
    count: 0,
    cards: [],
  })),
  server_now: '2026-12-30T08:00:00.000Z',
};

interface DealBoardBuilder {
  withCards: (cards: DealCard[]) => DealBoardBuilder;
  readOnly: () => DealBoardBuilder;
  build: () => DealBoard;
}

/** GET /crm/pipeline/custom: cards land in their stage, and each count follows. */
export function aDealBoard(board: DealBoard = BOARD): DealBoardBuilder {
  const next = (patch: Partial<DealBoard>) => aDealBoard({ ...board, ...patch });
  return {
    withCards: (cards) =>
      next({
        stages: board.stages.map((s) => {
          const mine = cards.filter((c) => c.stage_id === s.id);
          return { ...s, count: mine.length, cards: mine };
        }),
      }),
    readOnly: () => next({ can_move: false }),
    build: () => board,
  };
}

const VIEW: PipelinesView = {
  source: 'lead_status',
  can_manage: true,
  pipelines: [
    {
      id: PIPELINE,
      name: 'مسار الباقات',
      usable: true,
      stages: STAGES.map((id, i) => ({
        id,
        name: i === 0 ? 'تواصل أول' : 'عرض السعر',
        open_deals: 0,
      })),
    },
  ],
};

interface PipelinesViewBuilder {
  custom: () => PipelinesViewBuilder;
  empty: () => PipelinesViewBuilder;
  readOnly: () => PipelinesViewBuilder;
  build: () => PipelinesView;
}

/** GET /crm/pipelines. */
export function aPipelinesView(view: PipelinesView = VIEW): PipelinesViewBuilder {
  const next = (patch: Partial<PipelinesView>) => aPipelinesView({ ...view, ...patch });
  return {
    custom: () => next({ source: 'custom' }),
    empty: () => next({ pipelines: [] }),
    readOnly: () => next({ can_manage: false }),
    build: () => view,
  };
}
