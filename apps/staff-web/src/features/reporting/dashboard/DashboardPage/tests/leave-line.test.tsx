import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { DashboardPage } from '@/features/reporting/dashboard/DashboardPage';
import { leaveList } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { renderLeave, type LeaveRender } from '@/test/leave-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const LEAVES = '/lessons/in-leave';
const open = (on: boolean, more: LeaveRender = {}) =>
  renderLeave(<DashboardPage search={{ tab: 'leads' }} onSearch={vi.fn()} />, { on, ...more });

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(() => new Promise(() => undefined));
  mockApi.answer('GET', LEAVES, leaveList(3));
});

describe('the lessons in a leave, on the first page of the office (docs/83-hr.md §5.2)', () => {
  it('says how many need somebody, with the way to them', async () => {
    open(true);
    expect(await screen.findByText(counted(t.hr.standIn.web.needCount, 3))).toBeTruthy();
    const link = screen.getByRole('link', { name: t.hr.standIn.web.openList });
    expect(link.getAttribute('href')).toBe('/admin/leave-lessons');
  });

  it('a person without lessons.write: nothing is asked or said', () => {
    open(true, { keys: ['lessons.read', 'leads.read', 'availability.read'] });
    expect(screen.queryByRole('link', { name: t.hr.standIn.web.openList })).toBeNull();
    expect(mockApi.reads().map(({ path }) => path)).not.toContain(LEAVES);
  });

  it('the part off: nothing is asked or said', () => {
    open(false);
    expect(screen.queryByRole('link', { name: t.hr.standIn.web.openList })).toBeNull();
    expect(mockApi.reads().map(({ path }) => path)).not.toContain(LEAVES);
  });
});
