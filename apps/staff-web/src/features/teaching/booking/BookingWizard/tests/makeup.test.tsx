import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t, locale } from '@ab/web-kit';
import { mediaCardLabel } from '@/features/teaching/booking/invoice/ChatMediaPicker';
import {
  ABRAR,
  bookingBodies,
  next,
  pickSlot,
  routeSend,
  SLOT,
  STUDENT_ID,
} from '@/features/teaching/booking/wizard-fixture';
import type { BookSearch } from '@/features/teaching/booking/api';
import { MISSED, PHOTO, RESULT } from './makeup-fixture';
import { renderBooking as renderFor } from './makeup-harness';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

/** The cycle the suite reads times in (test-setup saves 24 h). */
const C12 = { cycle: '12', locale } as const;

interface LinkProps {
  to: string;
  search: Record<string, string>;
  children: ReactNode;
}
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
  Link: ({ to, search, children }: LinkProps) => (
    <a href={`${to}?${new URLSearchParams(search)}`}>{children}</a>
  ),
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

  it('a missed lesson’s «حجز تعويضي»: missed lesson → its teacher → slot → invoice from the chat → booked, no subscription', async () => {
    routeSend(apiSend, [RESULT]);
    renderBooking({ studentId: STUDENT_ID, kind: 'makeup', missedLessonId: MISSED.lesson_id });
    expect(
      await screen.findByRole('heading', { level: 1, name: t.booking.makeup.title }),
    ).toBeTruthy();
    expect(await screen.findByRole('radio', { name: t.booking.kind.makeup })).toHaveProperty(
      'checked',
      true,
    );
    // One student only: the sister is not offered.
    expect(screen.queryByRole('checkbox', { name: /جود/ })).toBeNull();
    next();

    // The drawer's lesson is already picked; the teacher comes preselected, no package step.
    const missed = await screen.findByRole('radio', {
      name: new RegExp(t.enums.lessonStatus.no_show),
    });
    await waitFor(() => expect(missed).toHaveProperty('checked', true));
    next();
    const teacher = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
    await waitFor(() => expect(teacher).toHaveProperty('checked', true));
    await pickSlot();
    expect(screen.queryByRole('checkbox', { name: t.enums.weekday[3] })).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
        false,
      ),
    );
    next();

    // The invoice is required for a makeup too; the guardian's chat photo is the proof.
    expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: t.booking.invoice.fromChat }));
    expect(apiFetch).toHaveBeenCalledWith('/threads/%2B966501234567/media');
    const dialog = await screen.findByRole('dialog', { name: t.booking.invoice.chatTitle });
    fireEvent.click(
      await within(dialog).findByRole('button', { name: mediaCardLabel(PHOTO, C12) }),
    );
    next();

    expect(screen.getByText(t.booking.makeup.missedLabel, { selector: 'dt' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.booking.submit }));
    expect(await screen.findByText(t.booking.makeup.booked)).toBeTruthy();
    const [body] = bookingBodies(apiSend);
    expect(body).toEqual({
      studentIds: [STUDENT_ID],
      teacherId: ABRAR.id,
      byday: [0],
      startTimeLocal: '17:00',
      tz: 'Asia/Riyadh',
      durationMin: 45,
      startsOn: '2026-10-04',
      kind: 'makeup',
      makeupOfLessonId: MISSED.lesson_id,
      invoice: { source: 'whatsapp', messageId: 'a1111111-1111-4111-8111-111111111111' },
      meetingLink: null,
      clientRequestId: expect.any(String),
      startsAt: SLOT,
    });
    expect(screen.queryByRole('button', { name: t.inbox.subscription.make })).toBeNull();
  });
});
