import { screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderAt } from '@/test/render-at';
import { LoginPage } from './LoginPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('read');
});

// Google Play: the privacy policy and the deletion page are reachable before signing in.
it('the sign-in footer links both legal pages', async () => {
  mockApi.onRead(() => ({ open: true }));
  renderAt(<LoginPage />, '/login');
  const nav = await screen.findByRole('navigation', { name: t.legal.links.nav });
  const hrefs = within(nav)
    .getAllByRole('link')
    .map((a) => a.getAttribute('href'));
  expect(hrefs).toEqual(['/privacy', '/delete-account']);
});
