import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t, renderWithClient } from '@ab/web-kit';
import { linkDetail } from '@/features/platform/short-links/shared/short-links.fixtures';
import { linkDetailSearch } from '@/features/platform/short-links/shared/link-routes';
import { LinkLists } from '@/features/platform/short-links/detail/LinkLists';

const D = t.shortLinks.detail;

describe('the link detail lists, one per tab (UX-R2-12)', () => {
  it('recipients first: only the users table, the tab badge counts failed sends', () => {
    renderWithClient(<LinkLists link={linkDetail()} tab="recipients" onTab={vi.fn()} />);
    expect(screen.getByRole('table', { name: D.users })).toBeTruthy();
    expect(screen.queryByRole('table', { name: D.visitorLog })).toBeNull();
    const tab = screen.getByRole('tab', { name: new RegExp(D.tabs.recipients) });
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(within(tab).getByText('1')).toBeTruthy();
    const panel = screen.getByRole('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
  });

  it('the visitors tab shows only the visitor log', () => {
    renderWithClient(<LinkLists link={linkDetail()} tab="visitors" onTab={vi.fn()} />);
    expect(screen.getByRole('table', { name: D.visitorLog })).toBeTruthy();
    expect(screen.queryByRole('table', { name: D.users })).toBeNull();
  });

  it('picking a tab asks the route for it', () => {
    const onTab = vi.fn();
    renderWithClient(<LinkLists link={linkDetail()} tab="recipients" onTab={onTab} />);
    fireEvent.click(screen.getByRole('tab', { name: D.tabs.visitors }));
    expect(onTab).toHaveBeenCalledWith('visitors');
  });

  it('no failed send: no badge on the recipients tab', () => {
    const link = linkDetail();
    const queued = link.userList.map((u) => ({ ...u, sendStatus: 'queued' as const }));
    const sent = { ...link, userList: queued };
    renderWithClient(<LinkLists link={sent} tab="recipients" onTab={vi.fn()} />);
    expect(screen.getByRole('tab', { name: D.tabs.recipients }).textContent).toBe(D.tabs.recipients);
  });

  it('a row has no resend button: the head resends to every failed person at once (UX-R2-13)', () => {
    renderWithClient(<LinkLists link={linkDetail()} tab="recipients" onTab={vi.fn()} />);
    const users = screen.getByRole('table', { name: D.users });
    expect(within(users).queryByRole('button')).toBeNull();
  });
});

describe('linkDetailSearch (?tab=)', () => {
  it('keeps a known tab and drops anything else', () => {
    expect(linkDetailSearch.parse({ tab: 'visitors' })).toEqual({ tab: 'visitors' });
    expect(linkDetailSearch.parse({ tab: 'nope' })).toEqual({ tab: undefined });
    expect(linkDetailSearch.parse({})).toEqual({ tab: undefined });
  });
});
