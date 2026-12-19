import { CrmScopeContext } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';
import type { CrmInboxScopeProps } from './CrmInboxScope.types';
import { useCrmInboxScope } from './use-crm-inbox-scope';

/** The inbox page's gated state: the switch, the preview and the chat opened from the list. */
export function CrmInboxScope({ children }: CrmInboxScopeProps) {
  const scope = useCrmInboxScope();
  return <CrmScopeContext value={scope}>{children}</CrmScopeContext>;
}
