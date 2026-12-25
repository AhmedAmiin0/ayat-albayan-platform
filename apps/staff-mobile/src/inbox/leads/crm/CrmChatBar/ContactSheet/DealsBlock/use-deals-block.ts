import { crmDealsOfChatQuery } from '@ab/client-core';
import type { DealOfChat } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { dealCalls } from '@/inbox/leads/pipeline/deal-api';
import { dealTitle } from '@/inbox/leads/pipeline/deal-words';
import { readsDeals } from '@/inbox/leads/pipeline/pipeline-source';
import { usePipelineAccess } from '@/inbox/leads/pipeline/use-pipeline-access';
import type { DealsBlockProps } from './DealsBlock.types';

const P = t.crm.pipeline;

/** The stage and the owner (the contact's chat owner) under a deal's title. */
const lineOf = (deal: DealOfChat): string =>
  `${deal.stage.name} · ${deal.owner === null ? P.owner.none : P.owner.spoken.replace('{name}', deal.owner.name)}`;

const rowsOf = (items: readonly DealOfChat[] = []) =>
  items.map((deal) => ({ deal, title: dealTitle(deal), line: lineOf(deal) }));

/**
 * The deals of the chat's contact: only on custom pipelines, with pipeline.read and
 * contacts.read, never for a teacher, and read only while the sheet is open.
 */
export function useDealsBlock({ open, id, teacher }: DealsBlockProps) {
  const access = usePipelineAccess();
  const shown = !teacher && readsDeals(access);
  const deals = useQuery({
    ...crmDealsOfChatQuery(dealCalls, id),
    staleTime: 0,
    enabled: shown && open && id.length > 0,
  });
  const items = deals.data?.items;
  return {
    shown,
    deals: rowsOf(items),
    empty: items?.length === 0,
  };
}
