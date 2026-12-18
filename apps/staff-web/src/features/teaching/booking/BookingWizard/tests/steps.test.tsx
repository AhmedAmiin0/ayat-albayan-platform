import { screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  ABRAR,
  next,
  pickTeacherAndSlot,
  routeSend,
} from '@/features/teaching/booking/wizard-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { renderBooking as renderBookingFor } from './booking-harness';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
const uploadToSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    search,
    children,
  }: {
    to: string;
    search: Record<string, string>;
    children: ReactNode;
  }) => <a href={`${to}?${new URLSearchParams(search)}`}>{children}</a>,
}));

const renderBooking = () => renderBookingFor(apiFetch);

describe('BookingWizard steps wait for a choice (R-SCH-06)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('«التالي» waits for a choice on each step', async () => {
    routeSend(apiSend, []);
    renderBooking();
    await screen.findByRole('checkbox', { name: /جود/ });
    next();
    await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
    expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
      true,
    );
    await pickTeacherAndSlot();
    const sunday = t.courseDays.timeFor.replace('{day}', t.enums.weekday[0]);
    const row = await screen.findByRole('region', { name: sunday });
    expect(within(row).getByRole('radio', { name: /^5:00 م/, checked: true })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
        false,
      ),
    );
  });
});
