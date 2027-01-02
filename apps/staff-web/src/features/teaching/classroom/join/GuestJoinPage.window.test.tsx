import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, opensAtText, t } from '@ab/web-kit';
import { fakeClient } from '@ab/web-kit/testing';
import { GuestJoinPage } from './GuestJoinPage';

const OPENS = '2026-10-03T14:45:00.000Z';
const CLOSES = '2026-10-03T15:30:00.000Z';
const EDGES = { opens_at: OPENS, closes_at: CLOSES };
const G = t.classroom.guest;
const AUTO = t.studentLink.page.autoHint;
const NAME = new RegExp(G.name);

const refusal = (body: object, status = 403) => new ApiError(status, body);
const OUTSIDE = refusal({ code: 'outside_lesson_window', ...EDGES });
const ROOM = { url: 'wss://lk', token: 'g', room: 'lesson-1', role: 'guest' as const };
const joinWith = vi.fn<(input: { linkToken: string; name: string }) => Promise<typeof ROOM>>();

const at = (iso: string) => vi.setSystemTime(new Date(iso));
const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const enter = () => screen.getByRole<HTMLButtonElement>('button', { name: G.join });

function open(problem?: (error: unknown) => string) {
  const client = fakeClient();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <GuestJoinPage
        linkToken="tok-1"
        joinWith={joinWith}
        make={() => client}
        {...(problem && { problem })}
      />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText(NAME), { target: { value: 'سلمى' } });
  return client;
}

async function press() {
  fireEvent.click(enter());
  await settle();
}

describe('GuestJoinPage outside the lesson’s window', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    joinWith.mockReset();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it.each([
    ['outside_lesson_window', OUTSIDE],
    ['join_not_open_yet', refusal({ code: 'join_not_open_yet', opens_at: OPENS })],
  ])('early (%s): says when, keeps the name and the button', async (_code, error) => {
    at('2026-10-03T14:00:00Z');
    joinWith.mockRejectedValue(error);
    open();
    await press();
    expect(screen.getByRole('alert').textContent).toBe(opensAtText(OPENS, '12', new Date(OPENS)));
    expect(screen.queryByText(AUTO)).toBeNull();
    expect(enter().disabled).toBe(false);
    expect(screen.getByLabelText<HTMLInputElement>(NAME).value).toBe('سلمى');
  });

  it('staff open the room early: a second press before the told time enters', async () => {
    at('2026-10-03T14:20:00Z');
    joinWith.mockRejectedValueOnce(OUTSIDE).mockResolvedValueOnce(ROOM);
    const client = open();
    await press();
    await press();
    await settle();
    expect(client.connect).toHaveBeenCalledWith('wss://lk', 'g');
  });

  it('says by itself when the room opens; one press with the same name enters', async () => {
    at('2026-10-03T14:44:30Z');
    joinWith.mockRejectedValueOnce(OUTSIDE).mockResolvedValueOnce(ROOM);
    const client = open();
    await press();
    await settle(29_000);
    expect(screen.getByRole('alert').textContent).toBe(opensAtText(OPENS, '12', new Date(OPENS)));
    await settle(1_000);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(G.openNow);
    expect(joinWith).toHaveBeenCalledTimes(1);
    await press();
    expect(joinWith).toHaveBeenLastCalledWith({ linkToken: 'tok-1', name: 'سلمى' });
    await settle();
    expect(client.connect).toHaveBeenCalledWith('wss://lk', 'g');
  });

  it('after the end: the time is over and who can send a new link, never a past time', async () => {
    at('2026-10-03T15:31:00Z');
    joinWith.mockRejectedValue(OUTSIDE);
    open();
    await press();
    expect(screen.getByRole('alert').textContent).toBe(G.over);
    expect(screen.queryByText(AUTO)).toBeNull();
  });

  it('after the end the server still decides: a second press asks again', async () => {
    at('2026-10-03T15:31:00Z');
    joinWith.mockRejectedValueOnce(OUTSIDE).mockResolvedValueOnce(ROOM);
    const client = open();
    await press();
    await press();
    await settle();
    expect(client.connect).toHaveBeenCalledWith('wss://lk', 'g');
  });

  it('left open from before the lesson until after it: the time is over', async () => {
    at('2026-10-03T14:44:00Z');
    joinWith.mockRejectedValue(OUTSIDE);
    open();
    await press();
    at('2026-10-03T15:30:00Z');
    await settle(1_001);
    expect(screen.getByRole('alert').textContent).toBe(G.over);
  });

  it('another refusal keeps its own line and the button', async () => {
    at('2026-10-03T14:00:00Z');
    joinWith.mockRejectedValue(refusal({ code: 'link_expired' }, 410));
    open();
    await press();
    expect(screen.getByRole('alert').textContent).toBe(t.classroom.error.link_expired);
    expect(enter().disabled).toBe(false);
  });

  it('a meeting keeps its own words and its button, early or late', async () => {
    at('2026-10-03T14:00:00Z');
    joinWith.mockRejectedValue(OUTSIDE);
    open(() => 'a meeting’s words');
    await press();
    expect(screen.getByRole('alert').textContent).toBe('a meeting’s words');
    expect(screen.queryByText(AUTO)).toBeNull();
    expect(enter().disabled).toBe(false);
  });
});
