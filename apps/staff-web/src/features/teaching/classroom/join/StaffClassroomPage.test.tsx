import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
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

const JOIN = { url: 'wss://lk', token: 'staff', room: 'lesson-9', role: 'teacher' };

function open() {
  const client = fakeClient();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StaffClassroomPage lessonId="l-9" make={() => client} />
    </QueryClientProvider>,
  );
  return client;
}

describe('StaffClassroomPage', () => {
  afterEach(() => {
    apiSend.mockReset();
    vi.restoreAllMocks();
  });

  it('asks the API for a token, then connects the room with it', async () => {
    apiSend.mockResolvedValue(JOIN);
    const client = open();
    await waitFor(() => expect(client.connect).toHaveBeenCalledWith('wss://lk', 'staff'));
    expect(apiSend).toHaveBeenCalledWith('POST', '/lessons/l-9/room/join');
  });

  it('too early: «تُفتح الساعة …» and a retry that asks again', async () => {
    apiSend.mockRejectedValueOnce(
      new ApiError(403, { code: 'join_not_open_yet', opens_at: '2026-10-03T15:45:00.000Z' }),
    );
    const client = open();
    expect((await screen.findByRole('alert')).textContent).toMatch(/\d{1,2}:\d{2} [صم]/);
    apiSend.mockResolvedValue(JOIN);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.retry }));
    await waitFor(() => expect(client.connect).toHaveBeenCalled());
    expect(apiSend).toHaveBeenCalledTimes(2);
  });

  it('in WhatsApp\'s browser, offers Chrome over the room while the room still connects', async () => {
    const ua = 'Mozilla/5.0 (Linux; Android 14; wv) Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24';
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
    apiSend.mockResolvedValue(JOIN);
    const client = open();
    expect(await screen.findByRole('button', { name: t.classroom.inApp.openChrome })).toBeTruthy();
    await waitFor(() => expect(client.connect).toHaveBeenCalledWith('wss://lk', 'staff'));
  });

  it.each([
    [410, 'join_closed'],
    [403, 'forbidden'],
    [503, 'classroom_not_configured'],
  ] as const)('%s %s is worded', async (status, code) => {
    apiSend.mockRejectedValue(new ApiError(status, { code, message: code }));
    open();
    expect(await screen.findByText(t.classroom.error[code])).toBeTruthy();
  });
});
