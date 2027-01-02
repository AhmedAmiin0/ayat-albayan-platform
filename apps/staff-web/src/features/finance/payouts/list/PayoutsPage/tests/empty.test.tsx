import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { mockApi, renderPage } from './payouts-page.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const button = () => screen.queryByRole('button', { name: t.payouts.generate });

describe('PayoutsPage: a month nobody calculated yet', () => {
  beforeEach(() => mockApi.reset('read'));

  it('with the right: the button, and the sentence that says to press it', async () => {
    renderPage([], 'month', signedIn('payouts.read', 'payouts.write'));
    expect(await screen.findByText(t.payouts.empty)).toBeTruthy();
    expect(button()).toBeTruthy();
    expect(screen.getByText(t.payouts.emptyHint).textContent).toContain(t.payouts.generate);
  });

  it('without it: neither the button nor a word about it', async () => {
    renderPage([], 'month', signedIn('payouts.read', 'payouts.approve'));
    expect((await screen.findByRole('heading', { level: 2 })).textContent).toBe(t.payouts.empty);
    expect(button()).toBeNull();
    expect(document.body.textContent).not.toContain(t.payouts.generate);
  });
});
