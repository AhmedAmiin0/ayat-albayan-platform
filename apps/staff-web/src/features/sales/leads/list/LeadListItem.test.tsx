import { leadListItem } from '@ab/shared/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LeadListItem } from './LeadListItem';
import type { LeadSort } from '@ab/client-core';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));

const LEAD = leadListItem({
  name: 'أم سهيلة',
  source: 'whatsapp_direct',
  created_at: '2026-09-28T10:00:00+00:00',
  last_inbound_at: '2026-10-02T08:00:00+00:00',
});

function renderRow(sort: LeadSort) {
  const noop = () => undefined;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ul>
        <LeadListItem
          lead={LEAD}
          sort={sort}
          confirming={false}
          busy={false}
          onAsk={noop}
          onKeep={noop}
          onMove={noop}
        />
      </ul>
    </QueryClientProvider>,
  );
}

describe('a lead row keeps its source and time in one place (UX-10)', () => {
  it('the source and the time share their own line, apart from the name', () => {
    renderRow({});
    const source = screen.getByText(t.enums.leadSource.whatsapp_direct);
    const name = screen.getByText('أم سهيلة');
    expect(source.parentElement).not.toBe(name.parentElement);
    expect(source.parentElement?.querySelector('time')).not.toBeNull();
  });

  it('the default order shows the last message time, named', () => {
    renderRow({});
    const time = document.querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe(LEAD.last_inbound_at);
    expect(time?.parentElement?.textContent).toContain(t.leads.lastInboundAt);
  });

  it('an added order shows when the lead arrived, named', () => {
    renderRow({ sort: 'created_at', dir: 'desc' });
    const time = document.querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe(LEAD.created_at);
    expect(time?.parentElement?.textContent).toContain(t.leads.age);
  });
});
