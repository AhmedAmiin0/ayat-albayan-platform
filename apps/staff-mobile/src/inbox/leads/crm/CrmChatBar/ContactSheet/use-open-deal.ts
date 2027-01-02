import type { DealOfChat } from '@ab/shared';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { useLater } from '@/core/lib/later';
import { inTree, useTreeBase } from '@/core/nav/tree-base';

/** iOS presents one sheet at a time: the route opens once the contact sheet has slid away. */
const AFTER_SHEET_MS = Platform.select({ ios: 350, default: 0 });

/**
 * «Open in the pipeline»: closes the sheet first, then goes back to the conversations screen on
 * the deal's pipeline and stage, everyone's deals shown (never pushed under an open sheet).
 */
export function useOpenDeal(close: () => void) {
  const base = useTreeBase();
  const later = useLater(AFTER_SHEET_MS);
  return (deal: DealOfChat) => {
    close();
    const params = { view: 'pipeline', pipeline: deal.pipeline.id, stage: deal.stage.id };
    const href = inTree(base, { pathname: '/inbox', params: { ...params, owner: 'all' } });
    later(() => router.dismissTo(href));
  };
}
