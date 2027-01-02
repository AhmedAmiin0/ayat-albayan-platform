import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SalesNav } from '@/features/sales/sales/SalesNav/SalesNav';

vi.mock('@tanstack/react-router', async () => ({ Link: (await import('@/features/reporting/dashboard/link-mock')).Link }));

describe('SalesNav', () => {
  it('has the salesperson’s pages in order: chats, contacts, the pipeline, students, teachers, running lessons, the schedule, subscriptions, templates, short links, meetings, earnings', () => {
    render(<SalesNav />);
    const nav = screen.getByRole('navigation', { name: t.sales.nav.label });
    expect(within(nav).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['المحادثات', '/sales/inbox'],
      ['جهات الاتصال', '/sales/contacts'],
      ['مسار المبيعات', '/sales/pipeline'],
      ['الطلاب', '/sales/students'],
      ['المعلمون', '/sales/teachers'],
      ['الحلقات الجارية', '/sales/live'],
      ['جدول الحلقات', '/sales/schedule'],
      ['الاشتراكات', '/sales/subscriptions'],
      ['القوالب', '/sales/templates'],
      ['الروابط المختصرة', '/sales/short-links'],
      ['الاجتماعات', '/sales/meetings'],
      ['محفظتي', '/sales/earnings'],
    ]);
  });

  it('no fixed bottom bar: a vertical list of 44px rows (the sheet), a row from 900px', () => {
    render(<SalesNav />);
    const nav = screen.getByRole('navigation');
    expect(nav.className).not.toMatch(/fixed/);
    expect(nav.querySelector('ul')?.className).toContain('shell:flex-row');
    for (const link of screen.getAllByRole('link')) expect(link.className).toContain('min-h-11');
  });

  it('«المحادثات» carries the unread count in its name while non-zero; none at 0', () => {
    const { unmount } = render(<SalesNav unread={4} />);
    const chats = screen.getByRole('link', { name: `${t.sales.nav.chats} ${t.nav.unread.replace('{n}', '4')}` });
    expect(chats.getAttribute('href')).toBe('/sales/inbox');
    expect(screen.getByRole('link', { name: t.sales.nav.live })).toBeTruthy();
    unmount();
    render(<SalesNav unread={0} />);
    expect(screen.getByRole('link', { name: t.sales.nav.chats }).textContent).toBe(t.sales.nav.chats);
  });
});
