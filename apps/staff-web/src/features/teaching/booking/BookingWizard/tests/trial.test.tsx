import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { BookSearch } from '@/features/teaching/booking/api';
import {
  ABRAR,
  bookingBodies,
  next,
  pickSlot,
  routeSend,
  SISTER_ID,
  STUDENT_ID,
} from '@/features/teaching/booking/wizard-fixture';
import { RESULT } from './makeup-fixture';
import { renderBooking as renderFor } from './makeup-harness';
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

const renderBooking = (search: BookSearch) => renderFor(apiFetch, search);

describe('BookingWizard: makeup and trial for a registered student (R-SCH-10, R-PAY-03)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a trial needs no invoice: no invoice step, nothing sent', async () => {
    routeSend(apiSend, [{ ...RESULT, invoice_id: null }]);
    renderBooking({ studentId: STUDENT_ID, kind: 'trial' });
    expect(await screen.findByRole('radio', { name: t.booking.kind.trial })).toHaveProperty(
      'checked',
      true,
    );
    fireEvent.click(await screen.findByRole('checkbox', { name: /جود/ }));
    expect(
      screen.getByRole('radio', { name: t.booking.kind.makeup }).hasAttribute('disabled'),
    ).toBe(false);
    next();
    fireEvent.click(await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) }));
    next();
    // Length only: no package options for a free trial.
    expect(screen.queryByRole('radio', { name: new RegExp(t.enums.packageSize['8']) })).toBeNull();
    await pickSlot();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
        false,
      ),
    );
    next();
    expect(screen.queryByRole('region', { name: t.booking.steps.invoice })).toBeNull();
    expect(screen.queryByText(t.booking.invoice.label)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.booking.submit }));
    await screen.findByRole('status');
    const [body] = bookingBodies(apiSend);
    expect(body).toMatchObject({
      kind: 'trial',
      package: 'trial',
      studentIds: [STUDENT_ID, SISTER_ID],
      byday: [0],
    });
    expect(body).not.toHaveProperty('invoice');
  });
});
