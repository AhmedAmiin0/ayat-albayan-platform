import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BookSearch } from '@/features/teaching/booking/api';
import { BookingPage } from '@/features/teaching/booking/BookingPage';
import {
  ABRAR,
  next,
  NOOR,
  respond,
  routeSend,
  SLOT,
  STUDENT_ID,
} from '@/features/teaching/booking/wizard-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

function renderBooking(search: BookSearch) {
  apiFetch.mockImplementation(respond);
  routeSend(apiSend, []);
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BookingPage search={{ studentId: STUDENT_ID, ...search }} onOpenStudent={vi.fn()} />
    </QueryClientProvider>,
  );
}

const startDate = () => screen.findByLabelText(new RegExp(`^${t.courseDays.startDate}`));
const SUNDAY_ROW = t.courseDays.timeFor.replace('{day}', t.enums.weekday[0]);
const days = () => screen.getByRole('group', { name: new RegExp(`^${t.booking.pickDays}`) });

async function toTeacherStep() {
  await screen.findByRole('checkbox', { name: /جود/ });
  next();
  return screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
}

describe('booking from a calendar free gap (R-SCH-06)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('preselects the gap’s teacher, then its start on the slot step', async () => {
    renderBooking({ teacherId: ABRAR.id, startsAt: SLOT });
    const abrar = await toTeacherStep();
    expect(abrar).toHaveProperty('checked', true);
    next();
    next();
    expect(await startDate()).toHaveProperty('value', '2026-10-04');
    const sunday = within(days()).getByRole('checkbox', { name: t.enums.weekday[0] });
    expect(sunday).toHaveProperty('checked', true);
    const row = screen.getByRole('region', { name: SUNDAY_ROW });
    const title = t.booking.dayAt.replace('{day}', t.enums.weekday[0]).replace('{time}', '5:00 م');
    expect(within(row).getByText(title)).toBeTruthy();
  });

  it('picking another teacher drops the hinted start', async () => {
    renderBooking({ teacherId: ABRAR.id, startsAt: SLOT });
    const noor = { ...NOOR, has_availability: true };
    apiFetch.mockImplementation((path: string) =>
      path.startsWith('/booking/teachers') ? Promise.resolve([ABRAR, noor]) : respond(path),
    );
    await toTeacherStep();
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(NOOR.display_name_ar) }));
    next();
    next();
    expect(await startDate()).toHaveProperty('value', '2026-10-03');
    expect(within(days()).queryAllByRole('checkbox', { checked: true })).toEqual([]);
  });

  it('a teacher the filters leave out is ignored', async () => {
    renderBooking({ teacherId: '00000000-0000-4000-8000-000000000000', startsAt: SLOT });
    const abrar = await toTeacherStep();
    expect(abrar).toHaveProperty('checked', false);
  });
});
