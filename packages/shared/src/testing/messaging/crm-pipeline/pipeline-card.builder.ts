import type { LeadStatus } from '@ab/catalog';
import type {
  PipelineCard,
  PipelineFamily,
  PipelineLock,
  PipelineMove,
  PipelinePerson,
  PipelineTrial,
} from '../../../messaging';

const BASE: PipelineCard = {
  lead_id: 'e1000000-0000-4000-8000-000000000001',
  stage: 'new',
  name: 'أم سارة',
  phone: '+966598917071',
  owner: null,
  channel: 'whatsapp',
  last_at: '2026-12-30T07:05:00.000Z',
  goal: null,
  last_preview: 'السلام عليكم',
  last_direction: 'inbound',
  last_media_mime: null,
  other_number: false,
  family: 'none',
  subscribed: false,
  trial: null,
  follow_up: null,
  moves: [],
  locked: null,
};

interface PipelineCardBuilder {
  withId: (id: string) => PipelineCardBuilder;
  inStage: (stage: LeadStatus) => PipelineCardBuilder;
  named: (name: string | null) => PipelineCardBuilder;
  withPhone: (phone: string | null) => PipelineCardBuilder;
  ownedBy: (owner: PipelinePerson | null) => PipelineCardBuilder;
  lastAt: (at: string) => PipelineCardBuilder;
  withGoal: (goal: string) => PipelineCardBuilder;
  ofFamily: (family: PipelineFamily, subscribed?: boolean) => PipelineCardBuilder;
  withTrial: (trial: PipelineTrial) => PipelineCardBuilder;
  following: (at: string | null, paused?: boolean) => PipelineCardBuilder;
  withMoves: (moves: PipelineMove[]) => PipelineCardBuilder;
  locked: (lock: PipelineLock) => PipelineCardBuilder;
  otherNumber: () => PipelineCardBuilder;
  build: () => PipelineCard;
}

/** One card of GET /crm/pipeline: `aPipelineCard().inStage('lost').named('x').build()`. */
export function aPipelineCard(card: PipelineCard = BASE): PipelineCardBuilder {
  const next = (patch: Partial<PipelineCard>) => aPipelineCard({ ...card, ...patch });
  return {
    withId: (lead_id) => next({ lead_id }),
    inStage: (stage) => next({ stage }),
    named: (name) => next({ name }),
    withPhone: (phone) => next({ phone }),
    ownedBy: (owner) => next({ owner }),
    lastAt: (last_at) => next({ last_at }),
    withGoal: (goal) => next({ goal }),
    ofFamily: (family, subscribed = false) => next({ family, subscribed }),
    withTrial: (trial) => next({ trial }),
    following: (at, paused = false) => next({ follow_up: { at, paused } }),
    withMoves: (moves) => next({ moves }),
    locked: (locked) => next({ locked }),
    otherNumber: () => next({ other_number: true }),
    build: () => card,
  };
}
