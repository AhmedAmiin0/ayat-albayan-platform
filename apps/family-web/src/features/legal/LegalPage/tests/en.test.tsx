import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderAt } from '@/test/render-at';
import { LegalPage } from '@/features/legal/LegalPage/LegalPage';
import { mockCall } from '@ab/testing/mock-call';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const mockApi = mockCall();
mockApi.onRead(() => Promise.resolve({ academy_contact: { email: 'help@example.org' } }));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

it.each(['privacy', 'deleteAccount'] as const)('%s reads English, no Arabic letters', async (p) => {
  renderAt(<LegalPage page={p} />, '/');
  const title = p === 'privacy' ? en.legal.privacy.title : en.legal.deletion.title;
  expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
  expect(await screen.findByRole('link', { name: 'help@example.org' })).toBeTruthy();
  // The page itself; the footer's language switch names Arabic in Arabic on purpose.
  expect(screen.getByRole('main').textContent).not.toMatch(/[\u0600-\u06FF]/);
  expect(screen.getByRole('contentinfo').textContent).toContain(en.legal.links.signIn);
});
