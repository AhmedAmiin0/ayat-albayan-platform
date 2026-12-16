import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { parseResponse } from '@ab/client-core';
import { AdminSessions } from '@/features/teaching/classroom/sessions/AdminSessions/AdminSessions';
import { classroomsTabSearch } from '@/features/teaching/classroom/sessions/AdminSessions';
import type { ClassroomsTab } from '@/features/teaching/classroom/sessions/AdminSessions';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const T = t.classroom.admin.tabs;

function open(tab: ClassroomsTab, onTab = vi.fn()) {
  mockApi.onRead(async () => []);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AdminSessions tab={tab} onTab={onTab} />
    </QueryClientProvider>,
  );
  return onTab;
}

describe('AdminSessions tabs (docs/66 §1: one list per view)', () => {
  afterEach(() => mockApi.reset('read'));

  it('shows the day lessons in the lessons tab and leaves the meetings list out', async () => {
    open('lessons');
    expect(await screen.findByText(t.classroom.admin.empty)).toBeTruthy();
    expect(screen.getByRole('tab', { name: T.lessons }).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByRole('heading', { name: t.meetings.internal.list })).toBeNull();
    expect(document.querySelectorAll('[data-table-box]')).toHaveLength(1);
  });

  it('shows only the internal meetings in the meetings tab, with no day switcher', async () => {
    open('meetings');
    expect(await screen.findByText(t.meetings.internal.empty)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.schedule.today })).toBeNull();
    expect(document.querySelectorAll('[data-table-box]')).toHaveLength(0);
  });

  it('reports the picked tab', async () => {
    const onTab = open('lessons');
    await screen.findByText(t.classroom.admin.empty);
    fireEvent.click(screen.getByRole('tab', { name: T.meetings }));
    expect(onTab).toHaveBeenCalledWith('meetings');
  });

  it('drops an unknown ?tab= and keeps a known one', () => {
    expect(classroomsTabSearch.parse({ tab: 'nope' })).toEqual({ tab: undefined });
    expect(classroomsTabSearch.parse({ tab: 'meetings' })).toEqual({ tab: 'meetings' });
    expect(classroomsTabSearch.parse({})).toEqual({ tab: undefined });
  });
});
