import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ContinueChoice } from './ContinueChoice';
import { RENEWAL_VIEW } from './course-fixture';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const NOW = '2026-10-03T09:00:00.000Z';
const open = () =>
  renderWithClient(
    <ContinueChoice
      view={RENEWAL_VIEW}
      draft={{ program: 'quran', genderPref: null }}
      now={NOW}
      onContinue={vi.fn()}
      onOther={vi.fn()}
    />,
  );
const same = () => screen.getByRole('button', { name: t.booking.courseChange.continueSameDays });

describe('«تابِع بنفس الأيام» while the previous teacher is read', () => {
  afterEach(() => apiFetch.mockReset());

  it('still loading: the status line says so, «تابِع» disabled, nothing said about her yet', async () => {
    apiFetch.mockReturnValue(new Promise(() => undefined));
    open();
    expect((await screen.findByRole('status')).textContent).toBe(t.common.loading);
    expect(same().hasAttribute('disabled')).toBe(true);
    expect(screen.queryByText(t.booking.courseChange.teacherUnavailable)).toBeNull();
  });

  it('the read failed: the error alert with a retry, never «unavailable»; the retry brings «تابِع» back', async () => {
    apiFetch.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([ABRAR]);
    open();
    expect((await screen.findByRole('alert')).textContent).toBe(t.common.error);
    expect(screen.queryByText(t.booking.courseChange.teacherUnavailable)).toBeNull();
    expect(same().hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: t.sales.retry }));
    await waitFor(() => expect(same().hasAttribute('disabled')).toBe(false));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks for this student: a girl may go on with the man who teaches her', async () => {
    const hers = { ...ABRAR, gender: 'male', girl_list: 'women_only', current_man: true };
    apiFetch.mockResolvedValue([hers]);
    open();
    await waitFor(() => expect(same().hasAttribute('disabled')).toBe(false));
    expect(apiFetch).toHaveBeenCalledWith(
      `/booking/teachers?program=quran&studentId=${RENEWAL_VIEW.student.id}`,
    );
  });

  it('a failed refetch keeps the old list but shows the error, «تابِع» disabled', async () => {
    apiFetch.mockResolvedValueOnce([ABRAR]).mockRejectedValue(new Error('offline'));
    const client = open();
    await waitFor(() => expect(same().hasAttribute('disabled')).toBe(false));
    await client.refetchQueries().catch(() => undefined);
    expect((await screen.findByRole('alert')).textContent).toBe(t.common.error);
    expect(same().hasAttribute('disabled')).toBe(true);
  });
});
