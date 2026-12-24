import { useLocalSearchParams, useNavigation } from 'expo-router';
import { usePermissions } from '@ab/mobile-kit';
import { canOpen } from '@/core/auth/route-permissions';
import { useTreeBase } from '@/core/nav/tree-base';
import { usePipelineAccess, type PipelineParams } from '@/inbox/leads/pipeline';
import { useCallsEnabled } from '@/inbox/thread/calls/state/call-context';
import { inboxParamsSchema, type InboxView } from './inbox-params.schemas';
import type { InboxNavigation } from './InboxScreen.types';

const ORDER: readonly InboxView[] = ['threads', 'leads', 'pipeline', 'calls'];

/**
 * The views this role has, in order: chats, leads (the admin tree), the pipeline (its switch and
 * key), calls (with calls on). The one shown is `?view=` when open, else the first open; a role
 * with one view gets it without the switcher (R-MOB-02). Picks go to this screen's own params,
 * so a link (the chat's «open in the pipeline») lands on a view, a pipeline and a stage.
 */
export function useInboxScreen() {
  const can = usePermissions();
  const navigation = useNavigation<InboxNavigation>();
  const { view: picked, ...pipeline } = inboxParamsSchema.parse(useLocalSearchParams());
  const threads = canOpen(can, 'inbox');
  const leads = useTreeBase() === '' && can('leads.read');
  const callsOn = useCallsEnabled();
  const has: Record<InboxView, boolean> = {
    threads,
    leads,
    pipeline: usePipelineAccess().read,
    calls: threads && callsOn,
  };
  const open = ORDER.filter((view) => has[view]);
  const view = open.find((v) => v === picked) ?? open[0] ?? 'threads';
  return {
    open,
    view,
    pick: (next: InboxView) => navigation.setParams({ view: next }),
    switcher: open.length >= 2,
    pipeline,
    onPipeline: (patch: PipelineParams) => navigation.setParams(patch),
  };
}
