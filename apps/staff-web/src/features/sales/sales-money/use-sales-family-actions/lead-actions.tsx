import { canLinkFamily } from '@ab/shared';
import { t } from '@ab/web-kit';
import { canRegisterFrom, SalesRegisterButton } from '@/features/messaging/inbox';
import { menuItem } from './menu-item';
import type { ActionSet, LeadActionsInput } from './use-sales-family-actions.types';

/** A chat with no students yet: register the lead, or link it to a family. */
export function leadActions({ thread, compact, mayLink, state }: LeadActionsInput): ActionSet {
  const lead = canRegisterFrom(thread) ? thread : null;
  const primary = lead && (
    <SalesRegisterButton compact={compact} onOpen={() => state.setRegistering(lead)} />
  );
  const leadId = mayLink && canLinkFamily(thread) ? thread.lead_id : null;
  const items = leadId
    ? [menuItem('link-family', t.inbox.linkFamily.action, () => state.setLinkingFamily(leadId))]
    : [];
  return { primary, items };
}
