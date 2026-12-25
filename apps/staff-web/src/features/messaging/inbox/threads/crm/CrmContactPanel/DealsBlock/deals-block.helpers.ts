import type { Permission } from '@ab/catalog';
import { crmDealCalls, type StaffTree } from '@ab/client-core';
import { crmSectionOn, type PublicSettings } from '@ab/settings';
import type { DealOfChat } from '@ab/shared';
import { call, t } from '@ab/web-kit';
import type { DealRowView } from './DealsBlock.types';

const P = t.crm.pipeline;

/** The deal routes (custom pipelines only); the block reads one. */
export const dealCalls = crmDealCalls(call);

const BOARD = { admin: '/admin/pipeline', sales: '/sales/pipeline' } as const;

/** A deal worded: its pipeline and stage, its owner, and the board of the viewer's tree. */
export const dealRow = (deal: DealOfChat, tree: 'admin' | 'sales'): DealRowView => ({
  id: deal.deal_id,
  title: deal.title ?? P.deals.hiddenTitle,
  place: `${deal.pipeline.name} · ${deal.stage.name}`,
  owner:
    deal.owner === null
      ? P.owner.none
      : P.owner.spoken.replace('{name}', `\u2068${deal.owner.name}\u2069`),
  link: {
    to: BOARD[tree],
    search: { pipeline: deal.pipeline.id, stage: deal.stage.id, owner: 'all' },
  },
});

/** Admin and sales see deals; a teacher never asks. */
export const dealsTree = (mode: StaffTree): 'admin' | 'sales' | null =>
  mode === 'teacher' ? null : mode;

interface ShownAsk {
  config: PublicSettings;
  can: (key: Permission) => boolean;
  tree: 'admin' | 'sales' | null;
  chat: string | null;
}

const onCustom = (config: PublicSettings): boolean =>
  crmSectionOn(config, 'pipeline') && config.crm_pipeline_source === 'custom';

const mayRead = (can: ShownAsk['can']): boolean => can('pipeline.read') && can('contacts.read');

/** Shown, and asked, only on custom pipelines, with both keys, for staff, on a known chat. */
export const dealsShown = ({ config, can, tree, chat }: ShownAsk): boolean =>
  onCustom(config) && mayRead(can) && tree !== null && chat !== null;
