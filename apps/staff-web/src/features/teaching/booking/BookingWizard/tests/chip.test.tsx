import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { BookSearch } from '@/features/teaching/booking/api';
import { BookingPage } from '@/features/teaching/booking/BookingPage';
import {
  ABRAR,
  respond,
  routeSend,
  SLOT,
  STUDENT_ID,
} from '@/features/teaching/booking/wizard-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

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
      <BookingPage search={search} onOpenStudent={vi.fn()} />
    </QueryClientProvider>,
  );
}
const chipText = () => t.booking.gapChip.split(' · ')[0] ?? '';

describe('the free gap chip (booking from the calendar)', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a gap with a start shows «حجز من فترة متاحة · <when>» above the steps, also before a student is picked', async () => {
    renderBooking({ teacherId: ABRAR.id, startsAt: SLOT });
    expect(await screen.findByText(new RegExp(chipText()))).toBeTruthy();
    expect(screen.getByRole('region', { name: t.booking.steps.students })).toBeTruthy();
  });

  it('no gap, no chip', async () => {
    renderBooking({ studentId: STUDENT_ID });
    await screen.findByRole('region', { name: t.booking.steps.students });
    expect(screen.queryByText(new RegExp(chipText()))).toBeNull();
  });
});
