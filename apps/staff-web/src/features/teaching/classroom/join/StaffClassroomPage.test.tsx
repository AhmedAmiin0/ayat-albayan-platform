import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { fakeClient, type FakeClient } from '@ab/web-kit/testing';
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

const WHATSAPP =
  'Mozilla/5.0 (Linux; Android 14; wv) Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24';

function open(client = fakeClient(), make: () => FakeClient = () => client) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StaffClassroomPage lessonId="l-9" make={make} />
    </QueryClientProvider>,
  );
  return client;
}

describe('StaffClassroomPage', () => {
  afterEach(() => {
    apiSend.mockReset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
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

  it('in WhatsApp\'s browser, offers Chrome inside the room, which still connects', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(WHATSAPP);
    apiSend.mockResolvedValue(JOIN);
    const client = open();
    const card = await screen.findByRole('complementary', { name: t.classroom.inApp.label });
    expect(screen.getByRole('main').contains(card)).toBe(true);
    await waitFor(() => expect(client.connect).toHaveBeenCalledWith('wss://lk', 'staff'));
  });

  it('«افتح في Chrome» leaves the room before Chrome opens the same page', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(WHATSAPP);
    const assign = vi.fn();
    vi.stubGlobal('location', { href: 'https://app.test/classroom/l-9', assign });
    apiSend.mockResolvedValue(JOIN);
    const client = open();
    fireEvent.click(await screen.findByRole('button', { name: t.classroom.inApp.openChrome }));
    expect(assign).toHaveBeenCalledOnce();
    const [left] = client.disconnect.mock.invocationCallOrder;
    const [opened] = assign.mock.invocationCallOrder;
    expect(left).toBeLessThan(opened ?? 0);
  });

  it('a notice closed once stays closed after a rejoin', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(WHATSAPP);
    apiSend.mockResolvedValue(JOIN);
    const first = fakeClient();
    const make = vi.fn<() => FakeClient>().mockReturnValueOnce(first).mockReturnValue(fakeClient());
    open(first, make);
    const card = await screen.findByRole('complementary', { name: t.classroom.inApp.label });
    fireEvent.click(within(card).getByRole('button', { name: t.common.close }));
    fireEvent.click(screen.getByRole('button', { name: t.classroom.leave }));
    fireEvent.click(await screen.findByRole('button', { name: t.classroom.rejoin }));
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('button', { name: t.classroom.leave })).toBeTruthy();
    expect(screen.queryByRole('complementary', { name: t.classroom.inApp.label })).toBeNull();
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

  it('ended for everyone while the lesson time runs: «أعِد فتح الحلقة» reopens, then joins', async () => {
    const until = '2999-01-01T00:00:00.000Z';
    const ended = { code: 'lesson_ended', reopen_until: until, may_reopen: true };
    apiSend.mockRejectedValueOnce(new ApiError(410, ended));
    const client = open();
    const state = { endedAt: null, reopened: true, end_opens_at: until, server_now: until };
    apiSend.mockResolvedValueOnce(state);
    apiSend.mockResolvedValue(JOIN);
    fireEvent.click(await screen.findByRole('button', { name: t.roomReopen.reopen }));
    await waitFor(() => expect(client.connect).toHaveBeenCalled());
    expect(apiSend).toHaveBeenCalledWith('POST', '/lessons/l-9/room/reopen');
  });

  it('an assistant, who may not reopen, gets the retry instead of «أعِد فتح الحلقة»', async () => {
    const until = '2999-01-01T00:00:00.000Z';
    const ended = { code: 'lesson_ended', reopen_until: until, may_reopen: false };
    apiSend.mockRejectedValue(new ApiError(410, ended));
    open();
    expect(await screen.findByRole('button', { name: t.roomReopen.retry })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.roomReopen.reopen })).toBeNull();
  });

  it('ended for everyone after the lesson time: today’s notice with a retry, no reopen', async () => {
    const ended = { code: 'lesson_ended', reopen_until: null, may_reopen: true };
    apiSend.mockRejectedValue(new ApiError(410, ended));
    open();
    expect(await screen.findByText(t.classroom.error.lesson_ended)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.classroom.retry })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.roomReopen.reopen })).toBeNull();
  });
});
