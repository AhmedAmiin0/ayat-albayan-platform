import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { HOURS, RIYADH_DAYS } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { LeaveListPage } from '@/features/teaching/schedule/stand-in';
import { LEAVE, leaveList } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { refusal, renderLeave } from '@/test/leave-harness';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const W = t.hr.standIn.web;
const ZONE = t.schedule.zoneNote.replace('{city}', t.tz['Asia/Riyadh']);

beforeEach(() => {
  mockApi.reset();
});

describe('the leaves whose lessons need a stand-in (docs/81 §5.2)', () => {
  it('one row a leave: the teacher, the days, how many lessons, and the way in', async () => {
    mockApi.answer('GET', '/lessons/in-leave', leaveList(4));
    renderLeave(<LeaveListPage />);
    const link = await screen.findByRole('link', { name: /محمود علي/ });
    expect(link.getAttribute('href')).toBe(`/admin/leave-lessons/${LEAVE}`);
    expect(link.textContent).toMatch(/17.*19 يناير · 3 أيام/);
    expect(link.textContent).toContain(counted(W.toDecideCount, 4));
    expect(link.textContent).toMatch(/الأحد 17 يناير/);
  });

  it.each([
    ['with hours reads in the zone the page names, uncounted', HOURS, /10:00 ص – .*2:00 م (?!·)/],
    [
      'of days typed in an office elsewhere reads as those days',
      RIYADH_DAYS,
      /17.*19 يناير · 3 أيام/,
    ],
  ])('a leave %s', async (_, span, text) => {
    mockApi.answer('GET', '/lessons/in-leave', leaveList(1, span));
    renderLeave(<LeaveListPage />);
    const link = await screen.findByRole('link', { name: /محمود علي/ });
    expect(link.textContent).toMatch(text);
    expect(screen.getByText(ZONE)).toBeTruthy();
  });

  it('nothing waits: says so, and how the list fills', async () => {
    mockApi.answer('GET', '/lessons/in-leave', leaveList(0));
    renderLeave(<LeaveListPage />);
    expect(await screen.findByText(W.listEmpty)).toBeTruthy();
    expect(screen.getByText(W.listEmptyHint)).toBeTruthy();
  });

  it('loads, and a failed read can be tried again', async () => {
    mockApi.answer('GET', '/lessons/in-leave', refusal(500));
    renderLeave(<LeaveListPage />);
    expect(screen.getByRole('status')).toBeTruthy();
    const retry = await screen.findByRole('button', { name: t.common.retry });
    mockApi.answer('GET', '/lessons/in-leave', leaveList(1));
    fireEvent.click(retry);
    expect(await screen.findByRole('link', { name: /محمود علي/ })).toBeTruthy();
  });

  it.each([
    ['the part is off', { on: false }],
    ['the person may not decide', { keys: ['lessons.read' as const] }],
  ])('is not there and asks nothing when %s', (_, options) => {
    renderLeave(<LeaveListPage />, options);
    expect(screen.getByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.reads()).toEqual([]);
  });
});
