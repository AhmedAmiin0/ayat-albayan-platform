import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { refusal, renderLeave, type LeaveRender } from '@/test/leave-harness';
import { leaves } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { TeachersPage } from '@/features/people/teachers/TeachersPage';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const LIST = { page: 1, sort: {}, filters: {} };
const W = t.hr.standIn.web;
const asked = () => mockApi.reads().map((r) => r.path);

async function show(options?: LeaveRender) {
  renderLeave(<TeachersPage list={LIST} onList={vi.fn()} onOpen={vi.fn()} />, options);
  await screen.findByText(t.teachers.empty);
}

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(() => ({ items: [], total: 0, page: 1, pageSize: 25 }));
  mockApi.answer('GET', '/lessons/in-leave', leaves(4));
});

describe('the teachers page leads to the lessons that need a stand-in (docs/81 §5.2)', () => {
  it('one line with the number, and the way to the list', async () => {
    await show();
    expect(await screen.findByText(counted(W.needCount, 4))).toBeTruthy();
    const link = screen.getByRole('link', { name: W.openList });
    expect(link.getAttribute('href')).toBe('/admin/leave-lessons');
  });

  it('no line when no lesson waits, and none when the number cannot be read', async () => {
    mockApi.answer('GET', '/lessons/in-leave', leaves(0));
    await show();
    await waitFor(() => expect(asked()).toContain('/lessons/in-leave'));
    expect(screen.queryByRole('link', { name: W.openList })).toBeNull();
  });

  it('a failed count breaks nothing on the page', async () => {
    mockApi.answer('GET', '/lessons/in-leave', refusal(500));
    await show();
    expect(screen.queryByRole('link', { name: W.openList })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['the part is off', { on: false }],
    ['the person may not decide', { keys: ['teachers.read' as const] }],
  ])('nothing is asked and nothing is shown when %s', async (_, options) => {
    await show(options);
    expect(asked()).not.toContain('/lessons/in-leave');
    expect(screen.queryByRole('link', { name: W.openList })).toBeNull();
  });
});
