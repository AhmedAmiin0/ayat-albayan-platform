import { CrmInboxList } from '@/inbox/leads/crm/CrmInboxList';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList';
import type { CrmListGateProps } from './CrmListGate.types';
import { useCrmListGate } from './use-crm-list-gate';

/** crm_inbox_enabled off: today's chats list exactly as it is (docs/77-crm-inbox-plan, kind A). */
export function CrmListGate(props: CrmListGateProps) {
  const gated = useCrmListGate();
  if (!gated) return <ThreadsList {...props} />;
  return <CrmInboxList {...props} />;
}
