import type { DealCardRow } from '@/modules/sales/pipeline/deals';
import type { PipelineListRow } from '@/modules/sales/pipeline/pipelines';

export const PIPE = 'd1000000-0000-4000-8000-000000000001';
export const PIPE2 = 'd1000000-0000-4000-8000-000000000002';
export const STAGE = 'd2000000-0000-4000-8000-000000000001';
export const STAGE2 = 'd2000000-0000-4000-8000-000000000002';
export const DEAL = 'd3000000-0000-4000-8000-000000000001';
export const CONTACT = 'd4000000-0000-4000-8000-000000000001';
export const CHAT = 'd5000000-0000-4000-8000-000000000001';

const BASE: DealCardRow = {
  deal_id: DEAL,
  stage_id: STAGE,
  title: 'باقة الأخوين',
  contact_id: CONTACT,
  name: 'عميل تجريبي',
  phone: '+966500006501',
  owner_id: null,
  channel: 'whatsapp',
  last_at: '2026-12-30T07:00:00.000Z',
  created_at: '2026-12-29T07:00:00.000Z',
  stage_count: 1,
};

interface DealRowBuilder {
  withId: (id: string) => DealRowBuilder;
  titled: (title: string | null) => DealRowBuilder;
  inStage: (stage: string) => DealRowBuilder;
  ownedBy: (id: string | null) => DealRowBuilder;
  lastAt: (at: string) => DealRowBuilder;
  counted: (n: number) => DealRowBuilder;
  build: () => DealCardRow;
}

/** One row of crm_deal_cards: `aDealRow().inStage(STAGE2).counted(3).build()`. */
export function aDealRow(row: DealCardRow = BASE): DealRowBuilder {
  const next = (patch: Partial<DealCardRow>) => aDealRow({ ...row, ...patch });
  return {
    withId: (deal_id) => next({ deal_id }),
    titled: (title) => next({ title }),
    inStage: (stage_id) => next({ stage_id }),
    ownedBy: (owner_id) => next({ owner_id }),
    lastAt: (last_at) => next({ last_at }),
    counted: (stage_count) => next({ stage_count }),
    build: () => row,
  };
}

interface ListBuilder {
  pipeline: (id: string, stages: readonly string[]) => ListBuilder;
  build: () => PipelineListRow[];
}

/**
 * Rows of crm_pipelines_list: `aPipelineList().pipeline(PIPE, [STAGE, STAGE2]).build()`. A
 * pipeline with no stage gives one row with null stage columns, as the RPC does.
 */
export function aPipelineList(rows: PipelineListRow[] = []): ListBuilder {
  return {
    pipeline: (id, stages) => {
      const at = new Set(rows.map((r) => r.pipeline_id)).size;
      const one = (stage: string | null, i: number): PipelineListRow => ({
        ...{ pipeline_id: id, pipeline_name: `مسار ${at + 1}`, pipeline_position: at },
        ...{ stage_id: stage, stage_name: stage === null ? null : `مرحلة ${i + 1}` },
        ...{ stage_position: stage === null ? null : i, open_deals: stage === null ? null : 0 },
      });
      const added = stages.length === 0 ? [one(null, 0)] : stages.map((s, i) => one(s, i));
      return aPipelineList([...rows, ...added]);
    },
    build: () => rows,
  };
}
