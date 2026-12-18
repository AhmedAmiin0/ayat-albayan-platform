import { learnServerTime } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { WEEKLY_SEEDS, weeklyRead } from '@ab/web-kit/testing';
import { byPath, mockCall } from '@ab/testing/mock-call';
import type { RouteOwner } from '@ab/catalog';
import { BookingModeContext } from '@/features/teaching/booking/mode';
import { CourseDaysPicker } from '@/features/teaching/booking/steps/slots/CourseDaysPicker';
import type { CourseDaysFrame } from '@/features/teaching/booking/steps/slots/CourseDaysPicker';
import { pickDay, SLOT } from '@/features/teaching/booking/wizard-fixture';

const reads = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => reads(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const SERVER = Date.parse('2026-10-03T09:00:00.000Z'); // Saturday 12:00 Riyadh
const FRAME: CourseDaysFrame = { tz: 'Asia/Riyadh', lessonsTotal: 8, perWeek: 2, usual: null };
const ASK = { teacherId: 't-1', durationMin: 45, studentIds: ['s-1'] };
const EMPTY = { picks: [], prefilled: [] };

function renderPicker(frame = FRAME, mode: RouteOwner = 'admin') {
  const onPlan = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BookingModeContext.Provider value={mode}>
        <CourseDaysPicker plan={EMPTY} onPlan={onPlan} frame={frame} ask={ASK} />
      </BookingModeContext.Provider>
    </QueryClientProvider>,
  );
  return onPlan;
}

const start = () => screen.getByLabelText(new RegExp(`^${t.courseDays.startDate}`));
const readPath = () => String(reads.mock.calls.at(-1)?.[0]);

describe('CourseDaysPicker: the first date, the days and their times (docs/75)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(SERVER));
    reads.mockResolvedValue(weeklyRead(WEEKLY_SEEDS));
  });
  afterEach(() => {
    learnServerTime(new Date(SERVER).toUTCString(), SERVER);
    vi.useRealTimers();
    reads.mockReset();
  });

  it('the start date opens on the server’s today in the course zone, not the device’s', () => {
    // The PC is two days behind; the API's Date header says Saturday 3 October.
    const device = Date.parse('2026-10-01T09:00:00.000Z');
    vi.setSystemTime(device);
    learnServerTime(new Date(SERVER).toUTCString(), device);
    renderPicker();
    expect(start()).toHaveProperty('min', '2026-10-03');
    expect(start()).toHaveProperty('value', '2026-10-03');
    expect(start().hasAttribute('max')).toBe(false);
  });

  it('a renewal never starts before the previous course ends, even typed earlier', () => {
    const onPlan = renderPicker({ ...FRAME, earliest: '2026-10-11', opensOn: '2026-10-11' });
    expect(start()).toHaveProperty('min', '2026-10-11');
    fireEvent.change(start(), { target: { value: '2026-10-05' } });
    expect(start()).toHaveProperty('value', '2026-10-11');
    expect(onPlan).toHaveBeenLastCalledWith({ picks: [], prefilled: [] });
  });

  it('hands the plan back only once every day has a time: Sunday 17:00 is 4 October', async () => {
    const onPlan = renderPicker();
    fireEvent.click(screen.getByRole('checkbox', { name: t.enums.weekday[0] }));
    expect(onPlan).toHaveBeenLastCalledWith({ picks: [], prefilled: [] });
    await pickDay(0, '17:00');
    expect(onPlan).toHaveBeenLastCalledWith({
      picks: [SLOT],
      prefilled: [{ at: SLOT, weekday: 0, startTimeLocal: '17:00' }],
    });
  });

  it('a later start date moves the first lesson to that week', async () => {
    const onPlan = renderPicker();
    await pickDay(0, '17:00');
    fireEvent.change(start(), { target: { value: '2026-10-05' } });
    expect(onPlan.mock.lastCall?.[0]).toMatchObject({ picks: ['2026-10-11T14:00:00.000Z'] });
    await waitFor(() => expect(readPath()).toContain('from=2026-10-05'));
  });

  it('reads the course’s weeks from the start for its students on the admin base', async () => {
    renderPicker();
    await waitFor(() => expect(readPath()).toMatch(/^\/booking\/weekly-slots\?/));
    expect(readPath()).toContain('weeks=8');
    expect(readPath()).toContain('studentIds=s-1');
    expect(readPath()).toContain('from=2026-10-03');
  });

  it('sales read their own base and cannot pick a time busy in a later week', async () => {
    renderPicker(FRAME, 'sales');
    await waitFor(() => expect(readPath()).toMatch(/^\/sales\/booking\/weekly-slots\?/));
    fireEvent.click(screen.getByRole('checkbox', { name: t.enums.weekday[0] }));
    const row = await screen.findByRole('region', {
      name: t.courseDays.timeFor.replace('{day}', t.enums.weekday[0]),
    });
    const evening = new RegExp(`^${t.courseDays.partOfDay.evening}`);
    fireEvent.click(within(row).getByRole('button', { name: evening }));
    const busy = await within(row).findByRole('radio', { name: /^5:30 م/ });
    expect(busy.hasAttribute('disabled')).toBe(true);
  });
});
