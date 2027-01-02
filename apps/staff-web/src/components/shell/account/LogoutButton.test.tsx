import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LogoutButton } from './LogoutButton';

const seen = vi.hoisted(() => ({ order: [] as unknown[] }));
vi.mock('@tanstack/react-router', async (original) => ({
  ...(await original<object>()),
  useNavigate: () => (to: unknown) => Promise.resolve(seen.order.push(to)),
}));
vi.mock('@ab/web-kit', async (original) => ({
  ...(await original<object>()),
  signOut: () => Promise.resolve(seen.order.push('signed out')),
}));

it('signs out, then goes to the sign-in page past any form that asks before leaving', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LogoutButton />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: t.auth.logout }));
  await waitFor(() =>
    expect(seen.order).toEqual(['signed out', { to: '/login', ignoreBlocker: true }]),
  );
});
