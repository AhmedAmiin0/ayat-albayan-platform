import type { RoomJoinResult } from '@ab/schedule';
import type { MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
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

/** The browser still asks for the microphone, or opens the camera: the start is not over. */
const opening = (initial: Parameters<typeof fakeClient>[0]) => {
  const client = fakeClient(initial);
  let resolve: (fails: MediaFailure[]) => void = () => undefined;
  const start = new Promise<MediaFailure[]>((done) => {
    resolve = done;
  });
  client.connect.mockReturnValue(start);
  return { client, started: (fails: MediaFailure[] = []) => act(async () => resolve(fails)) };
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  later += A_WHILE_MS;
  vi.setSystemTime(vi.getRealSystemTime() + later);
});
afterEach(() => void vi.useRealTimers());

describe('a room that moves while the microphone and camera still open', () => {
  const chosenAfter = (first: FakeClient) => {
    const second = fakeClient();
    const { unmount } = open(first);
    return {
      move: () => {
        move(first);
        unmount();
        open(second);
        return chosen(second);
      },
    };
  };

  it.each([
    ['neither is on yet', { micOn: false, camOn: false }, { mic: true, cam: true }],
    ['only the camera is not', { micOn: true, camOn: false }, { mic: true, cam: true }],
  ])('starts both in the new room when %s', (_when, initial, media) => {
    expect(chosenAfter(opening(initial).client).move()).toMatchObject(media);
  });

  it('keeps what was turned off meanwhile off', () => {
    const { client } = opening({ micOn: true, camOn: false });
    const room = chosenAfter(client);
    act(() => client.push({ micOn: false }));
    expect(room.move()).toMatchObject({ mic: false, cam: true });
  });

  it('opens nothing later that could not be opened at the start', async () => {
    const { client, started } = opening({ micOn: true, camOn: false });
    const room = chosenAfter(client);
    await started([{ device: 'cam', error: new Error('busy') }]);
    expect(room.move()).toMatchObject({ mic: true, cam: false });
  });
});

describe('the microphone and camera of a room that moved', () => {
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

  it('bring no device check back to a family that chose not to be remembered', async () => {
    const second = fakeClient();
    localStorage.setItem(
      'ab.classroom.media',
      JSON.stringify({ mic: true, cam: true, camId: 'c' }),
    );
    const first = fakeClient({ micOn: true, camOn: false });
    const { unmount } = open(first, 'family');
    await act(async () => undefined);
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
