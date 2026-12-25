import type { LeadStatus } from '@ab/catalog';
import type { PipelineCardRow } from '@/modules/sales/pipeline/board';

export const LEAD = 'e1000000-0000-4000-8000-000000000001';

const BASE: PipelineCardRow = {
  lead_id: LEAD,
  status: 'new',
  name: 'عميل تجريبي',
  phone: '+966500000501',
  owner_id: null,
  assigned_to: null,
  last_at: '2026-12-30T07:00:00.000Z',
  goal: null,
  last_body: 'السلام عليكم',
  last_direction: 'inbound',
  last_media_mime: null,
  family: 'none',
  subscribed: false,
  other_lead: false,
  follow_up_paused: false,
  follow_up_stage: 0,
  last_inbound_at: '2026-12-30T07:00:00.000Z',
  created_at: '2026-12-29T07:00:00.000Z',
  stage_count: 1,
};

interface CardRowBuilder {
  withId: (id: string) => CardRowBuilder;
  inStage: (status: LeadStatus) => CardRowBuilder;
  ofFamily: (family: 'none' | 'family' | 'teacher') => CardRowBuilder;
  withPhone: (phone: string | null) => CardRowBuilder;
  subscribed: () => CardRowBuilder;
  assignedTo: (id: string | null) => CardRowBuilder;
  ownedBy: (id: string | null) => CardRowBuilder;
  counted: (n: number) => CardRowBuilder;
  build: () => PipelineCardRow;
}

/** One row of crm_pipeline_cards: `aCardRow().inStage('trial_done').ofFamily('family').build()`. */
export function aCardRow(row: PipelineCardRow = BASE): CardRowBuilder {
  const next = (patch: Partial<PipelineCardRow>) => aCardRow({ ...row, ...patch });
  return {
    withId: (lead_id) => next({ lead_id }),
    inStage: (status) => next({ status }),
    ofFamily: (family) => next({ family }),
    withPhone: (phone) => next({ phone }),
    subscribed: () => next({ family: 'family', subscribed: true }),
    assignedTo: (assigned_to) => next({ assigned_to }),
    ownedBy: (owner_id) => next({ owner_id }),
    counted: (stage_count) => next({ stage_count }),
    build: () => row,
  };
}
