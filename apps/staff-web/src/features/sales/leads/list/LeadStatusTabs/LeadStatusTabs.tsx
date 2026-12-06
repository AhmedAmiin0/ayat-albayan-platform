import { Tabs, paneScroll, t, cn } from '@ab/web-kit';
import type { LeadStatusTabsProps } from './LeadStatusTabs.types';
import { useLeadStatusTabs } from './use-lead-status-tabs';

/**
 * Status filter as a vertical fihris beside the list, each with its count; chips under 900px
 * (R-LEAD-02, docs/07 §9, docs/65 UX-10).
 */
export function LeadStatusTabs({ value, filters, onChange }: LeadStatusTabsProps) {
  const { tabs, pick } = useLeadStatusTabs({ filters, onChange });
  return (
    <div className={cn('min-w-0', paneScroll)}>
      <Tabs
        orientation="vertical"
        label={t.leads.status}
        tabs={tabs}
        value={value ?? 'all'}
        onChange={pick}
      />
    </div>
  );
}
