import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InviteeSearch } from './InviteeSearch';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const options = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    kind: 'student',
    id: `00000000-0000-4000-8000-00000000000${i}`,
    name: `طالب ${i}`,
    code: `AB-000${i}`,
  }));

async function open(n: number) {
  apiFetch.mockResolvedValue(options(n));
  render(
    <QueryClientProvider client={client()}>
      <InviteeSearch kind="student" picked={[]} onAdd={vi.fn()} />
    </QueryClientProvider>,
  );
  return screen.findAllByRole('button', { name: /طالب/ });
}

afterEach(() => apiFetch.mockReset());

describe('InviteeSearch in the meeting dialogs (docs/65 UX-3)', () => {
  it('shows at most six options, so the dialog body stays the one scroller', async () => {
    expect(await open(9)).toHaveLength(6);
  });

  it('keeps a short option list whole', async () => {
    expect(await open(3)).toHaveLength(3);
  });

  it('puts the options in a list with no scroll box of its own', async () => {
    const [first] = await open(9);
    expect(first?.closest('ul')?.className).not.toMatch(/overflow|max-h-/);
  });
});
