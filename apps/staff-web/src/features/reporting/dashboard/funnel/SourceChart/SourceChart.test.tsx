import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY } from '@/features/reporting/dashboard/dashboard-fixture';
import { SourceChart } from './SourceChart';

const rows = SUMMARY.finance.by_source;

describe('leads by source as a bar list', () => {
  it('one bar per source: its leads, with how many subscribed', () => {
    render(<SourceChart rows={rows} />);
    const list = screen.getByRole('list', { name: t.dashboard.bySource });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain(t.enums.leadSource.facebook_ad);
    expect(items[0]?.textContent).toContain('1 من 4');
    expect(items[1]?.textContent).toContain(t.dashboard.unknownSource);
  });

  it('most leads first, whatever order the api sends', () => {
    render(<SourceChart rows={[...rows].reverse()} />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items[0]?.textContent).toContain(t.enums.leadSource.facebook_ad);
  });

  it('keeps every source figure in the table, money in whole units', () => {
    render(<SourceChart rows={rows} />);
    fireEvent.click(screen.getByRole('button', { name: t.dashboard.chartView.table }));
    const table = screen.getByRole('table', { name: t.dashboard.bySource });
    const head = within(table).getAllByRole('columnheader').map((h) => h.textContent);
    expect(head).toEqual([
      t.guardians.source,
      t.dashboard.leads,
      t.dashboard.converted,
      t.dashboard.conversion,
      t.dashboard.revenue,
      t.dashboard.teacherCost,
      t.dashboard.grossMargin,
    ]);
    const facebook = within(table).getAllByRole('row')[1]?.textContent ?? '';
    expect(facebook).toContain('25%');
    expect(facebook).toContain('285');
  });

  it('a source with no leads has no rate; the ad spend note stays under it', () => {
    render(<SourceChart rows={rows} />);
    fireEvent.click(screen.getByRole('button', { name: t.dashboard.chartView.table }));
    const unknown = within(screen.getByRole('table')).getAllByRole('row')[2]?.textContent;
    expect(unknown).toContain('—');
    expect(screen.getByText(t.dashboard.adSpendNote)).toBeTruthy();
  });

  it('no sources: one plain line instead of the bars', () => {
    render(<SourceChart rows={[]} />);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText(t.dashboard.noData)).toBeTruthy();
  });
});
