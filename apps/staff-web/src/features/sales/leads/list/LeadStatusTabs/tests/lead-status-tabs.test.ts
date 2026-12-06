import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { statusTabs } from '@/features/sales/leads/list/LeadStatusTabs/lead-status-tabs';

const countOf = (tabs: ReturnType<typeof statusTabs>, value: string) =>
  tabs.find((tab) => tab.value === value)?.count;

describe('statusTabs: the status fihris with its counts (docs/65 UX-10)', () => {
  it('names every status in funnel order after «All»', () => {
    const tabs = statusTabs(undefined);
    expect(tabs[0]).toMatchObject({ value: 'all', label: t.leads.filterAll });
    expect(tabs.map((tab) => tab.value)).toContain('no_reply');
    expect(tabs.every((tab) => tab.count === undefined)).toBe(true);
  });

  it('shows each count, zero for a status with none, and their sum on «All»', () => {
    const tabs = statusTabs([
      { status: 'new', n: 4 },
      { status: 'lost', n: 2 },
    ]);
    expect(countOf(tabs, 'new')).toBe(4);
    expect(countOf(tabs, 'contacted')).toBe(0);
    expect(countOf(tabs, 'all')).toBe(6);
  });

  it('speaks the label and the count apart, and only once the count is known', () => {
    const [all] = statusTabs([{ status: 'new', n: 4 }]);
    expect(all?.ariaLabel).toBe(
      t.leads.tabCount.replace('{status}', t.leads.filterAll).replace('{n}', '4'),
    );
    expect(statusTabs(undefined)[0]?.ariaLabel).toBeUndefined();
  });

  it('keeps the funnel groups', () => {
    const tabs = statusTabs([]);
    const separated = tabs.filter((tab) => tab.separatorBefore).map((tab) => tab.value);
    expect(separated).toEqual(['new', 'no_reply']);
  });
});
