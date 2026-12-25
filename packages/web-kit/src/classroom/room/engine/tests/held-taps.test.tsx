import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { RoomJoinResult } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { loading, TOKEN, URL } from './loading-room.fixture';

const JOIN: RoomJoinResult = { url: URL, token: TOKEN, room: 'lesson-1', role: 'teacher' };
const C = t.classroom;

function openSlowly(join = JOIN) {
  const { room, client, arrive } = loading();
  render(<ClassroomRoom join={join} make={() => room} />);
  return { client, arrive: () => act(async () => arrive()) };
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('the microphone and camera buttons while the call SDK is on its way', () => {
  it('two presses on the microphone leave it off', async () => {
    const { client, arrive } = openSlowly();
    press(C.micOn);
    press(C.micOff);
    expect(screen.getByRole('button', { name: C.micOn })).toBeTruthy();
    await arrive();
    expect(client.connect).toHaveBeenCalledWith(URL, TOKEN, { mic: false, cam: true });
    expect(client.setMic).not.toHaveBeenCalled();
  });

  it('three presses on the camera leave it on, and the button shows each one', async () => {
    const { client, arrive } = openSlowly();
    press(C.camOn);
    press(C.camOff);
    press(C.camOn);
    expect(screen.getByRole('button', { name: C.camOff })).toBeTruthy();
    await arrive();
    expect(client.connect).toHaveBeenCalledWith(URL, TOKEN, { mic: true, cam: true });
  });
});

describe('a room that moves to another engine before the devices of the join start', () => {
  let rooms = 1;
  /** Its own room each time: what one test carries must not reach the next. */
  const nextRoom = () => ({ ...JOIN, room: `lesson-${(rooms += 1)}` });
  /** The devices a room is asked to start with when it opens again. */
  const devicesOf = (join: RoomJoinResult) => {
    const next = fakeClient();
    render(<ClassroomRoom join={join} make={() => next} />);
    return next.connect.mock.calls[0]?.[2];
  };
  const afterMove = async (presses: readonly string[], before: readonly RoomStatus[]) => {
    const join = nextRoom();
    const { client, arrive } = openSlowly(join);
    client.connect.mockReturnValue(new Promise(() => undefined));
    presses.forEach(press);
    await arrive();
    before.forEach((status) => act(() => client.push({ status })));
    act(() => client.push({ status: 'moved' }));
    cleanup();
    return devicesOf(join);
  };

  it.each([
    ['before it was live', []],
    ['right after it was live', ['connected']],
  ] as const)('keeps a microphone closed during the download closed: %s', async (_when, before) => {
    const media = await afterMove([C.micOn, C.micOff], before);
    expect(media).toMatchObject({ mic: false, cam: true });
  });

  it('starts both when nothing was pressed', async () => {
    expect(await afterMove([], ['connected'])).toMatchObject({ mic: true, cam: true });
  });

  it('keeps a press the engine had no time to answer before the room moved', async () => {
    localStorage.setItem('ab.classroom.media', JSON.stringify({ mic: false, cam: false }));
    const join = nextRoom();
    const client = fakeClient({ status: 'connecting' });
    client.setMic.mockResolvedValue(undefined);
    render(<ClassroomRoom join={join} make={() => client} variant="family" />);
    press(C.micOn);
    act(() => client.push({ status: 'moved' }));
    cleanup();
    localStorage.clear();
    expect(devicesOf(join)).toMatchObject({ mic: true, cam: false });
  });

  it('starts one that was closed and opened again', async () => {
    const media = await afterMove([C.camOn, C.camOff, C.camOn], []);
    expect(media).toMatchObject({ mic: true, cam: true });
  });
});

describe('lazyRoom: a device asked for before the SDK is here', () => {
  it('counts over the device check, on the device chosen there', async () => {
    const { room, client, arrive } = loading();
    const joined = room.connect(URL, TOKEN, { mic: true, cam: false, camId: 'back' });
    await room.setCamera(true);
    expect(room.snapshot()).toMatchObject({ micOn: false, camOn: true });
    arrive();
    await joined;
    const media = { mic: true, cam: true, camId: 'back' };
    expect(client.connect).toHaveBeenCalledWith(URL, TOKEN, media);
  });

  it('reads as the engine says once it is open: a tap then goes to the engine', async () => {
    const { room, client, arrive } = loading();
    // Like the real one, which tells its listeners only of a change.
    vi.spyOn(client, 'subscribe').mockReturnValue(() => undefined);
    const seen = vi.fn();
    room.subscribe(seen);
    await room.setMic(true);
    expect(seen).toHaveBeenLastCalledWith(expect.objectContaining({ micOn: true }));
    arrive();
    await room.connect(URL, TOKEN);
    expect(seen).toHaveBeenLastCalledWith(expect.objectContaining({ micOn: false }));
    expect(room.snapshot().micOn).toBe(false);
    await room.setMic(true);
    expect(client.setMic).toHaveBeenCalledExactlyOnceWith(true);
  });
});
