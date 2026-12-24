import type { ReactNode } from 'react';
import { t, FilterPills, Screen } from '@ab/mobile-kit';
import { LeadsList } from '@/inbox/leads/list/LeadsList';
import { CrmListGate } from '@/inbox/leads/crm';
import { PipelineView } from '@/inbox/leads/pipeline';
import { CallsLog } from '@/inbox/thread/calls/log/CallsLog';
import type { InboxView } from './inbox-params.schemas';
import { useInboxScreen } from './use-inbox-screen';

const LABELS: Readonly<Record<InboxView, () => string>> = {
  threads: () => t.inbox.title,
  leads: () => t.nav.leads,
  pipeline: () => t.crm.pipeline.title,
  calls: () => t.calls.log.title,
};

type InboxState = ReturnType<typeof useInboxScreen>;
type Body = (switcher: ReactNode, s: InboxState) => ReactNode;

const BODIES: Readonly<Record<InboxView, Body>> = {
  threads: (switcher) => <CrmListGate switcher={switcher} />,
  leads: (switcher) => <LeadsList switcher={switcher} />,
  pipeline: (switcher, s) => (
    <PipelineView switcher={switcher} params={s.pipeline} onParams={s.onPipeline} />
  ),
  calls: (switcher) => <CallsLog switcher={switcher} />,
};

/** R-MOB-02: a role with only one view (chats, leads or the pipeline) gets it alone. */
export function InboxScreen() {
  const s = useInboxScreen();
  const switcher = s.switcher ? (
    <FilterPills
      items={s.open.map((value) => ({ value, label: LABELS[value]() }))}
      value={s.view}
      onChange={s.pick}
      accessibilityLabel={t.nav.conversations}
    />
  ) : null;
  return <Screen list>{BODIES[s.view](switcher, s)}</Screen>;
}
