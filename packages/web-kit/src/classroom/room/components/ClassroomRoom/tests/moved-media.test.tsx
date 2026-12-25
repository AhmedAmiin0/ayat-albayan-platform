import type { RoomJoinResult } from '@ab/schedule';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { fakeClient, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const JOIN: RoomJoinResult = { url: '', token: 'tok', room: 'lesson-1', role: 'teacher' };
const A_WHILE_MS = 10 * 60_000;
let later = 0;

type Side = 'staff' | 'family';

const open = (client: FakeClient, side: Side = 'staff', join = JOIN) =>
  render(<ClassroomRoom join={join} make={() => client} variant={side} onRejoin={vi.fn()} />);

const chosen = (client: FakeClient) => client.connect.mock.calls[0]?.[2];

/** Agora's client closes the microphone and the camera before it says that the room moved. */
const move = (client: FakeClient) =>
  act(() => client.push({ status: 'moved', micOn: false, camOn: false }));

describe('the microphone and camera of a room that moved', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    later += A_WHILE_MS;
    vi.setSystemTime(vi.getRealSystemTime() + later);
  });
  afterEach(() => void vi.useRealTimers());

  it('start again as the person last had them', () => {
    const [first, second] = [fakeClient({ micOn: true, camOn: true }), fakeClient()];
    const { unmount } = open(first);
    act(() => first.push({ camOn: false }));
    move(first);
    unmount();
    open(second);
    expect(chosen(second)).toMatchObject({ mic: true, cam: false });
  });

  it('stay off when the staff muted the person', () => {
    const [first, second] = [fakeClient({ micOn: true, camOn: true }), fakeClient()];
    const { unmount } = open(first);
    act(() => first.push({ micOn: false }));
    move(first);
    unmount();
    open(second);
    expect(chosen(second)).toMatchObject({ mic: false, cam: true });
  });

  it('bring no device check back to a family that chose not to be remembered', () => {
    const second = fakeClient();
    localStorage.setItem(
      'ab.classroom.media',
      JSON.stringify({ mic: true, cam: true, camId: 'c' }),
    );
    const first = fakeClient({ micOn: true, camOn: false });
    const { unmount } = open(first, 'family');
    move(first);
    unmount();
    localStorage.clear();
    open(second, 'family');
    expect(screen.queryByText(t.roomFlow.check.title)).toBeNull();
    expect(chosen(second)).toMatchObject({ mic: true, cam: false, camId: 'c' });
  });

  it('go to the join that follows only: a later one is a new choice', () => {
    const [first, second, third] = [fakeClient({ micOn: true }), fakeClient(), fakeClient()];
    const moved = open(first);
    move(first);
    moved.unmount();
    open(second).unmount();
    open(third);
    expect(third.connect).toHaveBeenCalledWith('', 'tok');
  });

  it('are not taken to another room', () => {
    const [first, second] = [fakeClient({ micOn: true }), fakeClient()];
    const { unmount } = open(first);
    move(first);
    unmount();
    open(second, 'staff', { ...JOIN, room: 'lesson-2' });
    expect(second.connect).toHaveBeenCalledWith('', 'tok');
  });
});
