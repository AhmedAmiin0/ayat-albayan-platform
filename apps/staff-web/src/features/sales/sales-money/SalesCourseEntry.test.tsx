import { uid } from '@/features/messaging/inbox/testing/uid';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { detail, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane';
import { COURSE_VIEW } from './course/course-fixture';
import { OPEN_SUB, student } from './sales-money-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const FAMILY = {
  guardian_id: uid('g-1'),
  lead_id: null,
  lead_status: null,
  guardian_name: 'أم سهيلة',
} as const;
const BLOCKED = { ...COURSE_VIEW, blocked: 'course_exists' as const };

const openMore = async () =>
  fireEvent.click(await screen.findByRole('button', { name: t.common.more }));

function openChat(students: ReturnType<typeof student>[]) {
  routeFetch(apiFetch, [
    ['/threads/%2B966501234567', detail([], FAMILY)],
    ['/messaging/templates', []],
    ['/leads?', { items: [], total: 0, page: 1, pageSize: 5 }],
    ['/settings', {}],
    ['/sales/money/family', { students }],
    ['/sales/booking/course', BLOCKED],
  ]);
  renderWithClient(
    <InboxModeContext.Provider value="sales">
      <ThreadPane phone={PHONE} listSearch={{ page: 1 }} />
    </InboxModeContext.Provider>,
  );
}

describe('the entries to «أيام الحلقات» (owner 2026-10-18)', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('ONE entry, no child named (owner 2026-10-29); with several, the children with a subscription to follow are picked first', async () => {
    openChat([
      student({ status: 'active' }),
      student({ id: uid('p'), name: 'جود', status: 'pending_subscription' }),
      student({ id: uid('r'), name: 'يوسف', status: 'pending_renewal' }),
      student({ id: uid('t'), name: 'مريم', status: 'trial' }),
    ]);
    await openMore();
    expect(await screen.findAllByRole('button', { name: t.booking.courseDays })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: / — / })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.booking.courseDays }));
    const choice = within(await screen.findByRole('dialog', { name: t.booking.courseDays }));
    expect(
      choice.getAllByRole('button', { name: /سهيلة|جود|يوسف|مريم/ }).map((b) => b.textContent),
    ).toEqual([
      expect.stringContaining('سهيلة'),
      expect.stringContaining('جود'),
      expect.stringContaining('يوسف'),
    ]);
    fireEvent.click(choice.getByRole('button', { name: /سهيلة/ }));
    expect(await screen.findByText(t.booking.courseBlocked.course_exists)).toBeTruthy();
  });

  it('one child with a course: the entry opens its dialog straight away', async () => {
    openChat([
      student({ status: 'active' }),
      student({ id: uid('t'), name: 'مريم', status: 'trial' }),
    ]);
    await openMore();
    fireEvent.click(await screen.findByRole('button', { name: t.booking.courseDays }));
    expect(await screen.findByText(t.booking.courseBlocked.course_exists)).toBeTruthy();
  });

  it('a trial student alone: no «أيام الحلقات»', async () => {
    openChat([student({ status: 'trial' })]);
    await screen.findByRole('button', { name: t.salesMoney.newSubscription });
    expect(screen.queryByRole('button', { name: t.booking.courseDays })).toBeNull();
  });

  it('a new, trial or expired student holding an unpaid package gets «أيام الحلقات» too', async () => {
    openChat([
      student({ status: 'trial', open: [OPEN_SUB] }),
      student({ id: uid('e'), name: 'جود', status: 'expired', open: [OPEN_SUB] }),
    ]);
    await openMore();
    fireEvent.click(await screen.findByRole('button', { name: t.booking.courseDays }));
    const choice = within(await screen.findByRole('dialog', { name: t.booking.courseDays }));
    expect(choice.getByRole('button', { name: /سهيلة/ })).toBeTruthy();
    expect(choice.getByRole('button', { name: /جود/ })).toBeTruthy();
  });
});
