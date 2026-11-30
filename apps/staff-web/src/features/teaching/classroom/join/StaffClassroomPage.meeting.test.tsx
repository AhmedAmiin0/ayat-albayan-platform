import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { joinMeeting } from '@/features/teaching/meetings/internal/internal-api';
import { ApiError, t } from '@ab/web-kit';
import { fakeClient } from '@ab/web-kit/testing';
import { StaffClassroomPage } from './StaffClassroomPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function open() {
  const client = fakeClient();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StaffClassroomPage lessonId="m-1" join={joinMeeting} make={() => client} />
    </QueryClientProvider>,
  );
  return client;
}

describe('StaffClassroomPage for an internal meeting (/meeting/:id)', () => {
  afterEach(() => {
    cleanup();
    mockApi.reset('write');
  });

  it('joins through the meeting route and connects the same room UI', async () => {
    mockApi.onWrite(() => ({ url: 'wss://lk', token: 'm', room: 'meeting-m-1', role: 'teacher' }));
    const client = open();
    await waitFor(() => expect(client.connect).toHaveBeenCalledWith('wss://lk', 'm'));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/meetings/m-1/join',
      body: undefined,
    });
  });

  it('410 meeting_ended is worded', async () => {
    mockApi.onWrite(() =>
      Promise.reject(new ApiError(410, { code: 'meeting_ended', message: 'meeting_ended' })),
    );
    open();
    expect(await screen.findByText(t.classroom.error.meeting_ended)).toBeTruthy();
  });
});
