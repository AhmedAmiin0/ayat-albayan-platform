import { useState } from 'react';
import { usePermissions } from '@ab/mobile-kit';
import { canOpen } from '@/core/auth/route-permissions';
import { useTreeBase } from '@/core/nav/tree-base';
import { usePipelineAccess } from '@/inbox/leads/pipeline';
import { useCallsEnabled } from '@/inbox/thread/calls/state/call-context';
import type { InboxView } from './InboxScreen.types';

const ORDER: readonly InboxView[] = ['threads', 'leads', 'pipeline', 'calls'];

/**
 * The views this role has, in order: chats, leads (the admin tree), the pipeline (its switch and
 * key), calls (with calls on). The one shown is the picked one when open, else the first open;
 * a role with one view gets it without the switcher (R-MOB-02).
 */
export function useInboxScreen() {
  const can = usePermissions();
  const threads = canOpen(can, 'inbox');
  const leads = useTreeBase() === '' && can('leads.read');
  const pipeline = usePipelineAccess().read;
  const callsOn = useCallsEnabled();
  const calls = threads && callsOn;
  const has: Record<InboxView, boolean> = { threads, leads, pipeline, calls };
  const open = ORDER.filter((view) => has[view]);
  const [picked, setPicked] = useState<InboxView>('threads');
  const view = open.includes(picked) ? picked : (open[0] ?? 'threads');
  return { open, view, pick: setPicked, switcher: open.length >= 2 };
}
