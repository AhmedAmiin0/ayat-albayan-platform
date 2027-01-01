import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { RoomJoinResult } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { loading, TOKEN, URL } from './loading-room.fixture';

const JOIN: RoomJoinResult = { url: URL, token: TOKEN, room: 'lesson-1', role: 'teacher' };
const C = t.classroom;

function openSlowly() {
  const { room, client, arrive } = loading();
  render(<ClassroomRoom join={JOIN} make={() => room} />);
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
