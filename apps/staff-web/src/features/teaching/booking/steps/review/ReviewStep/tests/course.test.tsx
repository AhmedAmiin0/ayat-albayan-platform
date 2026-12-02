import type { RouteOwner as BookingMode } from '@ab/catalog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { emptyDraft, withPicks, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { BookingModeContext } from '@/features/teaching/booking/mode';
import { ReviewStep } from '@/features/teaching/booking/steps/review/ReviewStep/ReviewStep';
import { ABRAR, SLOT, STUDENT_ID, WED_SLOT } from '@/features/teaching/booking/wizard-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const BASE: BookingDraft = {
  ...emptyDraft(),
  students: [{ id: STUDENT_ID, name: 'سهيلة', code: 'AB-0183' }],
  teacher: ABRAR,
  ...withPicks([SLOT, WED_SLOT]),
};
const COURSE: BookingDraft = {
  ...BASE,
  course: { perWeek: 2, lessonsTotal: 8, package: '8', startsOn: '2026-10-03' },
};
const CLASH = { kind: 'teacher_busy', startsAt: SLOT, endsAt: SLOT };

/** Own link state so typing the link re-renders like the wizard does. */
function Review({ draft, onChangeSlot }: { draft: BookingDraft; onChangeSlot: () => void }) {
  const [link, setLink] = useState('');
  const d = { ...draft, meetingLink: link };
  return (
    <ReviewStep
      draft={d}
      onMeetingLink={setLink}
      onChangeSlot={onChangeSlot}
      onInvoice={vi.fn()}
      onBooked={vi.fn()}
      onPatch={vi.fn()}
    />
  );
}

function renderReview(draft: BookingDraft, mode: BookingMode) {
  const onChangeSlot = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BookingModeContext.Provider value={mode}>
        <Review draft={draft} onChangeSlot={onChangeSlot} />
      </BookingModeContext.Provider>
    </QueryClientProvider>,
  );
  return onChangeSlot;
}

const checks = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter(([, path]) => path.endsWith('/check'));

afterEach(() => mockApi.reset('write'));

describe('the review step’s series check (owner 2026-10-18)', () => {
  it('the admin’s review never asks POST /booking/check, not on mount nor while typing the link', () => {
    renderReview(BASE, 'admin');
    fireEvent.change(screen.getByLabelText(new RegExp(t.booking.meetingLink)), {
      target: { value: 'https://meet.example/a' },
    });
    expect(checks()).toHaveLength(0);
    expect(screen.getByRole('button', { name: t.booking.submit }).hasAttribute('disabled')).toBe(
      false,
    );
  });

  it('a course with a clash lists it with only «اختر موعدًا آخر»: no «احجز», no reason, no override', async () => {
    mockApi.onWrite(() => ({ conflicts: [CLASH] }));
    const onChangeSlot = renderReview(COURSE, 'sales');
    fireEvent.click(await screen.findByRole('button', { name: t.booking.changeSlot }));
    expect(onChangeSlot).toHaveBeenCalled();
    expect(checks()[0]?.[1]).toBe('/sales/booking/check');
    expect(screen.queryByRole('button', { name: t.booking.submit })).toBeNull();
    expect(screen.queryByRole('button', { name: t.booking.override })).toBeNull();
    expect(screen.queryByLabelText(new RegExp(t.booking.overrideReason))).toBeNull();
  });

  it('a course whose check failed says why, with «اختر موعدًا آخر» and no «احجز»', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(500, { code: 'internal' })));
    renderReview(COURSE, 'sales');
    expect(await screen.findByRole('button', { name: t.booking.changeSlot })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.booking.submit })).toBeNull();
  });

  it('a clean course check enables «احجز»', async () => {
    mockApi.onWrite(() => ({ conflicts: [] }));
    renderReview(COURSE, 'sales');
    const submit = await screen.findByRole('button', { name: t.booking.submit });
    await vi.waitFor(() => expect(submit.hasAttribute('disabled')).toBe(false));
    expect(screen.queryByRole('button', { name: t.booking.changeSlot })).toBeNull();
  });
});
