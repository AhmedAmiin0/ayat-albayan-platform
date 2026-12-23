import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UserRole } from '@ab/catalog';
import { ApiError, meQuery, t, type Me } from '@ab/web-kit';
import { fakeClient } from '@ab/web-kit/testing';
import { StaffClassroomPage } from './StaffClassroomPage';
import { bySend, mockCall } from '@ab/testing/mock-call';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function open(role: UserRole) {
  const client = new QueryClient();
  const me: Me = { id: 'u1', email: null, role, permissions: [] };
  client.setQueryData(meQuery.queryKey, me);
  const assign = vi.fn();
  vi.stubGlobal('location', { href: 'https://app.test/classroom/l-9', assign });
  render(
    <QueryClientProvider client={client}>
      <StaffClassroomPage lessonId="l-9" make={() => fakeClient()} />
    </QueryClientProvider>,
  );
  return assign;
}

const back = () => screen.findByRole('button', { name: t.mobileRoom.back });

describe('StaffClassroomPage: a way out of every end screen', () => {
  afterEach(() => {
    apiSend.mockReset();
    vi.unstubAllGlobals();
  });

  it('a room that closed for good leads back to the teacher’s lessons', async () => {
    const ended = { code: 'lesson_ended', reopen_until: '2000-01-01T00:00:00.000Z' };
    apiSend.mockRejectedValue(new ApiError(410, { ...ended, may_reopen: false }));
    const assign = open('teacher');
    fireEvent.click(await back());
    expect(assign).toHaveBeenCalledWith('/teacher');
  });

  it('a refused join offers back beside retry, to the admin’s home', async () => {
    apiSend.mockRejectedValue(new ApiError(403, { code: 'not_your_lesson' }));
    const assign = open('admin');
    fireEvent.click(await back());
    expect(screen.getByRole('button', { name: t.classroom.retry })).toBeTruthy();
    expect(assign).toHaveBeenCalledWith('/admin');
  });
});
