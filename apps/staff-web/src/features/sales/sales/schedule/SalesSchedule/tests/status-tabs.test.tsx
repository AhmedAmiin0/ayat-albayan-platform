import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { scheduleLesson } from '@/features/sales/sales/academy.fixtures';
import { renderWithQuery } from '@/features/sales/sales/academy.test-utils';
import { SalesSchedule } from '@/features/sales/sales/schedule/SalesSchedule';
import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search.schemas';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const rights = vi.hoisted(() => ({ keys: [] as string[] }));
vi.mock('@/features/people/auth', async (orig) => ({
  ...(await orig<object>()),
  usePermissions: () => ({ permissions: rights.keys, can: (k: string) => rights.keys.includes(k) }),
}));

const s = t.sales.academySchedule;
const kid = (id: string, name: string) => [{ id, code: 'AB-0001', name }];
const DAY = [
  scheduleLesson({ id: 'a', status: 'scheduled', students: kid('s1', 'سلمى') }),
  scheduleLesson({ id: 'b', status: 'confirmed', students: kid('s2', 'خالد') }),
  scheduleLesson({ id: 'c', status: 'cancelled_by_admin', students: kid('s3', 'هدى') }),
  scheduleLesson({ id: 'd', status: 'completed', students: kid('s4', 'زيد') }),
];

function renderDay(search: SalesScheduleSearch, lessons = DAY, confirmation = true) {
  mockApi.onRead(async ({ path }) =>
    path.startsWith('/sales/schedule') ? { date: '2026-10-12', lessons } : [],
  );
  const onSearch = vi.fn();
  renderWithQuery(<SalesSchedule search={search} onSearch={onSearch} />, confirmation);
  return onSearch;
}

afterEach(() => {
  mockApi.reset('read');
  rights.keys = [];
});

describe('SalesSchedule status tabs', () => {
  it('counts each tab from the whole day and names the pending one «يحتاج تأكيد»', async () => {
    renderDay({ date: '2026-10-12' });
    await screen.findByText('سلمى');
    const tabs = within(screen.getByRole('tablist', { name: s.status.label })).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      `${s.status.all}4`,
      `${s.status.scheduled}1`,
      `${s.status.confirmed}1`,
      `${s.status.cancelled}1`,
    ]);
    expect(s.status.scheduled).toBe('يحتاج تأكيد');
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');
  });

  it('reads «قادمة» for the pending tab when confirmation is off', async () => {
    renderDay({ date: '2026-10-12' }, DAY, false);
    await screen.findByText('سلمى');
    expect(screen.getAllByRole('tab')[1]?.textContent).toBe(`${t.lessons.noConfirm.scheduledShort}1`);
  });

  it('shows only the selected tab’s lessons inside its panel', async () => {
    renderDay({ date: '2026-10-12', tab: 'confirmed' });
    const panel = await screen.findByRole('tabpanel');
    expect(await within(panel).findByText('خالد')).toBeTruthy();
    expect(within(panel).queryByText('سلمى')).toBeNull();
    expect(within(panel).queryByText('هدى')).toBeNull();
    expect(panel.getAttribute('aria-labelledby')).toBe(
      screen.getByRole('tab', { selected: true }).id,
    );
  });

  it('a tab goes to the URL beside the day, and all leaves it out', async () => {
    const onSearch = renderDay({ date: '2026-10-12', tab: 'confirmed' });
    await screen.findByText('خالد');
    fireEvent.click(screen.getAllByRole('tab')[3] as HTMLElement);
    expect(onSearch).toHaveBeenLastCalledWith({ date: '2026-10-12', tab: 'cancelled' });
    fireEvent.click(screen.getAllByRole('tab')[0] as HTMLElement);
    expect(onSearch).toHaveBeenLastCalledWith({ date: '2026-10-12' });
  });

  it('an empty tab on a busy day says no lesson has this status', async () => {
    renderDay({ date: '2026-10-12', tab: 'scheduled' }, [DAY[1], DAY[2]].flatMap((l) => l ?? []));
    expect(await screen.findByText(s.status.empty)).toBeTruthy();
    expect(screen.queryByText(s.empty)).toBeNull();
  });
});

describe('SalesSchedule head line', () => {
  it('tells a viewer with lesson rights to open a lesson to act on it', async () => {
    rights.keys = ['lessons.confirm'];
    renderDay({ date: '2026-10-12' });
    expect(await screen.findByText(s.actHint)).toBeTruthy();
    expect(screen.queryByText(s.readOnly)).toBeNull();
  });

  it('keeps the view-only line for a viewer without lesson rights', async () => {
    renderDay({ date: '2026-10-12' });
    expect(await screen.findByText(s.readOnly)).toBeTruthy();
    expect(screen.queryByText(s.actHint)).toBeNull();
  });
});
