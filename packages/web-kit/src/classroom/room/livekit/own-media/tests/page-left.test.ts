import { describe, expect, it, vi } from 'vitest';
import { away, back, inRoom, onFakeTime, pass, WINDOWS } from './in-room.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);
onFakeTime();

describe('keepDevices: a phone leaves the page and comes back', () => {
  it('closes the camera while away, so nobody sees a black picture, and opens it on return', async () => {
    const { cam, mic, lost } = await inRoom();
    await away();
    expect(cam.own.isMuted).toBe(true);
    expect(mic.own.isMuted).toBe(false);
    await back();
    expect(cam.own.isMuted).toBe(false);
    expect(cam.open).toHaveBeenCalledOnce();
    await pass(60_000);
    expect(cam.open).toHaveBeenCalledOnce();
    expect(lost).not.toHaveBeenCalled();
  });

  it('is nobody else’s act: no «the teacher closed your camera» on the return', async () => {
    const { staff } = await inRoom();
    await away();
    await back(60_000);
    expect(staff).not.toHaveBeenCalled();
  });

  it('leaves the camera alone on a short look away', async () => {
    const { cam } = await inRoom();
    await away(1000);
    await back(60_000);
    expect(cam.open).not.toHaveBeenCalled();
    expect(cam.own.isMuted).toBe(false);
  });

  it('opens it again after a short look away that took the camera', async () => {
    const { cam } = await inRoom();
    await away(1000);
    cam.own.mediaStreamTrack.muted = true;
    await back();
    expect(cam.open).toHaveBeenCalledOnce();
    expect(cam.own.mediaStreamTrack.muted).toBe(false);
  });

  it('a camera the person had closed stays closed', async () => {
    const { media, cam } = await inRoom();
    await media.press('cam', false);
    await away();
    await back(60_000);
    expect(cam.open).not.toHaveBeenCalled();
  });

  it('a microphone the absence ended is opened again too', async () => {
    const { mic, lost } = await inRoom();
    await away();
    mic.own.mediaStreamTrack.stop();
    await back(60_000);
    expect(mic.open).toHaveBeenCalledOnce();
    expect(mic.own.mediaStreamTrack.readyState).toBe('live');
    expect(lost).not.toHaveBeenCalled();
  });

  it('a microphone that ends just after the return is opened too: it is looked at again', async () => {
    const { mic } = await inRoom();
    await away();
    await back();
    mic.own.mediaStreamTrack.stop();
    expect(mic.open).not.toHaveBeenCalled();
    await pass(3100);
    expect(mic.open).toHaveBeenCalledOnce();
    expect(mic.own.mediaStreamTrack.readyState).toBe('live');
  });

  it('nothing is opened once the room is over', async () => {
    const { media, cam } = await inRoom();
    await away();
    media.stop();
    await back(60_000);
    expect(cam.open).not.toHaveBeenCalled();
  });

  it('a computer keeps its camera on behind another window', async () => {
    const { cam } = await inRoom(WINDOWS);
    await away(60_000);
    expect(cam.own.isMuted).toBe(false);
    await back(60_000);
    expect(cam.open).not.toHaveBeenCalled();
  });
});
