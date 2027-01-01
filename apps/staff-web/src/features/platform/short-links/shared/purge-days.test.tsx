import { fillSlots } from '@ab/client-core';
import { RULES, withRules } from '@ab/client-core/short-links/testing';
import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { renderWithClient, t } from '@ab/web-kit';
import { ShortLinkDetailPage } from '@/features/platform/short-links/detail/ShortLinkDetailPage';
import { ShortLinksPage } from '@/features/platform/short-links/list/ShortLinksPage';
import { linkDetail, linkRow } from './short-links.fixtures';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ can: () => true, loaded: true }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useNavigate: () => vi.fn(),
}));

const X = t.shortLinks.expiry;
/** Ended on 5 October and deleted 14 days later, on the 19th (30 days would be 4 November). */
const ENDED = { status: 'expired', expiresAt: '2026-10-05T09:00:00.000Z' } as const;
const REVOKED = { ...ENDED, status: 'revoked', code: 'R4tX8bWe' } as const;
const slots = { date: '5 أكتوبر', purge: '19 أكتوبر' };

const serve = (answer: unknown) =>
  mockApi.onRead(
    withRules(
      () => answer,
      () => ({ ...RULES, purgeDays: 14 }),
    ),
  );

afterEach(() => mockApi.clear());

it('the list counts the deletion of an ended and of a stopped link in the days of the server', async () => {
  serve({ rows: [linkRow(ENDED), linkRow(REVOKED)], total: 2 });
  renderWithClient(<ShortLinksPage section="sales" search={{}} onSearch={vi.fn()} />);
  expect(await screen.findByText(fillSlots(X.purgeOn, { date: slots.purge }))).toBeTruthy();
  expect(await screen.findByText(fillSlots(X.revoked, slots))).toBeTruthy();
});

it('the page of an ended link counts in them too', async () => {
  serve(linkDetail(ENDED));
  const { code } = linkDetail();
  renderWithClient(
    <ShortLinkDetailPage section="sales" code={code} tab="recipients" onTab={vi.fn()} />,
  );
  expect(await screen.findByText(fillSlots(X.ended, slots))).toBeTruthy();
});
