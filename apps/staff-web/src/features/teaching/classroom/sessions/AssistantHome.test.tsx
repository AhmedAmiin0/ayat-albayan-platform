import { currentServerNow } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { AssistantHome } from './AssistantHome';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const iso = (offsetMin: number) =>
  new Date(currentServerNow().getTime() + offsetMin * 60_000).toISOString();
const row = (id: string, start: number, status = 'confirmed') => ({
  lesson_id: id,
  starts_at: iso(start),
  ends_at: iso(start + 45),
  status,
  teacher_name: 'أبرار',
  student_names: ['سهيلة', 'جود'],
});

function open(rows: unknown[]) {
  mockApi.onRead(() => rows);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AssistantHome />
    </QueryClientProvider>,
  );
}

describe('AssistantHome', () => {
  afterEach(() => mockApi.reset('read'));

  it('asks for the local day and lists sessions with names and teacher', async () => {
    open([row('l-1', 5)]);
    expect(await screen.findByText(/سهيلة، جود/)).toBeTruthy();
    expect(screen.getByText(/أبرار/)).toBeTruthy();
    const url = mockApi.reads().map((r): [string] => [r.path])[0]?.[0] as string;
    expect(url).toMatch(/^\/assistants\/me\/lessons\?from=.+&to=.+/);
  });

  it('«ادخل الحلقة» is a link when open and disabled when far off', async () => {
    open([row('l-open', 5), row('l-later', 300)]);
    const link = await screen.findByRole('link', { name: t.classroom.enter });
    expect(link.getAttribute('href')).toBe('/classroom/l-open');
    expect(screen.getAllByRole('button', { name: t.classroom.enter })).toHaveLength(1);
    expect(screen.getByRole('button', { name: t.classroom.enter })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('hides cancelled sessions, and says when there is nothing today', async () => {
    open([row('l-x', 5, 'cancelled_by_admin')]);
    expect(await screen.findByText(t.classroom.assistants.homeEmpty)).toBeTruthy();
  });
});
