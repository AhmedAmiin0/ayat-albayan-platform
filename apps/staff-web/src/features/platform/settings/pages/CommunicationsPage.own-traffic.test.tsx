import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderCommunications } from '@/features/platform/settings/pages/testing/communications-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const h = t.communicationsHub;
afterEach(() => apiFetch.mockReset());

// Messages between the academy's own numbers are hidden everywhere; the count shows here.
describe('«التواصل» › «نظرة عامة» › «رسائل بين أرقام الأكاديمية»', () => {
  it('the last 7 days’ count from GET /admin/numbers/own-traffic, with what it means', async () => {
    renderCommunications({ read: apiFetch });
    const region = await screen.findByRole('region', { name: h.ownTrafficTitle });
    expect(await within(region).findByText(h.ownTrafficCount.replace('{n}', '3'))).toBeTruthy();
    expect(within(region).getByText(h.ownTrafficHint)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/admin/numbers/own-traffic');
  });
});
