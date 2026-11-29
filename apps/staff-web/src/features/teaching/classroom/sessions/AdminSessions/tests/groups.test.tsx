import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { AdminSessions } from '@/features/teaching/classroom/sessions/AdminSessions/AdminSessions';
import { ID, lesson } from '@/features/teaching/classroom/sessions/AdminSessions.fixture';
import { mockCall } from '@ab/testing/mock-call';
import { parseResponse } from '@ab/client-core';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const noRetry = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

function open(rows: unknown[]) {
  mockApi.onRead(async ({ path }) => (path.startsWith('/lessons?') ? rows : []));
  render(
    <QueryClientProvider client={noRetry()}>
      <AdminSessions />
    </QueryClientProvider>,
  );
}

describe('AdminSessions groups and cards', () => {
  afterEach(() => mockApi.reset('read'));

  it('groups the day into «الآن», «قادمة» and «انتهت», each saying when it is empty', async () => {
    open([lesson(ID.open, 5), lesson(ID.later, 400)]);
    const now = await screen.findByRole('region', {
      name: new RegExp(`^${t.classroom.admin.groups.now}`),
    });
    expect(now.textContent).toContain('سهيلة');
    expect(now.textContent).toContain(t.classroom.admin.live);
    const ended = screen.getByRole('region', {
      name: new RegExp(`^${t.classroom.admin.groups.ended}`),
    });
    expect(ended.textContent).toContain(t.classroom.admin.groupEmpty.ended);
    const upcoming = screen.getByRole('region', {
      name: new RegExp(`^${t.classroom.admin.groups.upcoming}`),
    });
    expect(upcoming.textContent).toContain(t.enums.lessonStatus.confirmed);
  });

  it('folds the link actions behind «خيارات أخرى» on phones; the header keeps a slot for more actions', async () => {
    mockApi.onRead(async ({ path }) => (path.startsWith('/lessons?') ? [lesson(ID.open, 5)] : []));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AdminSessions actions={<button type="button">إجراء إضافي</button>} />
      </QueryClientProvider>,
    );
    const more = await screen.findByRole('button', { name: t.classroom.admin.more });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(
      screen.getByRole('button', { name: t.classroom.copyLink }).closest('.max-sm\\:hidden'),
    ).toBeTruthy();
    fireEvent.click(more);
    expect(
      screen.getByRole('button', { name: t.classroom.copyLink }).closest('.max-sm\\:hidden'),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'إجراء إضافي' }).closest('[data-slot=header-actions]'),
    ).toBeTruthy();
  });
});
