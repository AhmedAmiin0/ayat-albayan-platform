import type { Permission } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import { firstSalesRoute, SALES_FALLBACK } from './first-sales-route';

vi.mock('@tanstack/react-router', () => ({ Link: () => null }));

const holding =
  (...held: Permission[]) =>
  (p: Permission) =>
    held.includes(p);

describe('firstSalesRoute (/sales landing)', () => {
  it('the default role lands on the chats', () => {
    expect(firstSalesRoute(holding('inbox.read', 'self.sales_academy', 'self.sales'))).toBe(
      '/sales/inbox',
    );
  });

  it('without inbox.read: the next allowed nav item, in nav order', () => {
    expect(firstSalesRoute(holding('self.sales_academy', 'self.sales_earnings'))).toBe(
      '/sales/students',
    );
    expect(firstSalesRoute(holding('self.sales_earnings', 'meetings.read'))).toBe(
      '/sales/meetings',
    );
    expect(firstSalesRoute(holding('self.sales_earnings'))).toBe('/sales/earnings');
  });

  it('contacts come last, so a switched-off contacts page is never the landing', () => {
    expect(firstSalesRoute(holding('contacts.read', 'meetings.read'))).toBe('/sales/meetings');
    expect(firstSalesRoute(holding('contacts.read'))).toBe('/sales/contacts');
  });

  it('the pipeline comes last too: a user whose only page is the pipeline lands on it', () => {
    expect(firstSalesRoute(holding('pipeline.read', 'meetings.read'))).toBe('/sales/meetings');
    expect(firstSalesRoute(holding('pipeline.read'))).toBe('/sales/pipeline');
    expect(firstSalesRoute(holding('pipeline.read', 'contacts.read'))).toBe('/sales/contacts');
  });

  it('nothing open: «حسابي»', () => {
    expect(firstSalesRoute(holding())).toBe(SALES_FALLBACK);
  });
});
