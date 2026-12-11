import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { intlLocale } from '@ab/core';
import { t, locale } from '@ab/web-kit';
import { AdminSessions } from '@/features/teaching/classroom/sessions/AdminSessions/AdminSessions';
import { ID, lesson } from '@/features/teaching/classroom/sessions/AdminSessions.fixture';
import { mockCall } from '@ab/testing/mock-call';
import { parseResponse, currentServerNow } from '@ab/client-core';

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

describe('AdminSessions (/admin/classrooms)', () => {
  afterEach(() => mockApi.reset('read'));

  it("lists every teacher's lessons of the day with teacher, students and «ادخل الحلقة»", async () => {
    open([lesson(ID.open, 5), lesson(ID.later, 400)]);
    expect(await screen.findAllByText(/أبرار/)).not.toHaveLength(0);
    expect(screen.getAllByText(/سهيلة/).length).toBeGreaterThan(0);
    const url = mockApi
      .reads()
      .map((r): [string] => [r.path])
      .find(([p]) => p.startsWith('/lessons?'))?.[0] as string;
    expect(url).toMatch(/^\/lessons\?from=.+&to=.+/);
    expect(screen.getByRole('link', { name: t.classroom.enter }).getAttribute('href')).toBe(
      `/classroom/${ID.open}`,
    );
  });

  it('an answer that is not a lesson list shows the error', async () => {
    open([{ id: 'l-open' }]);
    expect(await screen.findByText(t.common.error)).toBeTruthy();
  });

  it('names the day as before: «الخميس، 29 أكتوبر» in the browser zone', async () => {
    open([]);
    await screen.findByText(t.classroom.admin.empty);
    const start = currentServerNow();
    start.setHours(0, 0, 0, 0);
    const old = new Intl.DateTimeFormat(intlLocale(locale), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    expect(screen.getByText(old.format(start))).toBeTruthy();
  });

  it('hides cancelled lessons and says when the day is empty', async () => {
    open([lesson(ID.x, 5, 'cancelled_by_admin')]);
    expect(await screen.findByText(t.classroom.admin.empty)).toBeTruthy();
  });

  it('moves a day with the arrows and comes back with «اليوم»', async () => {
    open([]);
    await screen.findByText(t.classroom.admin.empty);
    const today = screen.getByRole('button', { name: t.schedule.today });
    expect(today).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: t.schedule.nextDay }));
    expect(today).toHaveProperty('disabled', false);
    fireEvent.click(today);
    expect(today).toHaveProperty('disabled', true);
  });
});
