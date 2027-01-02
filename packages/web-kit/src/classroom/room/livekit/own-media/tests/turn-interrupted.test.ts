import { describe, expect, it, vi } from 'vitest';
import { away, back, held, inRoom, onFakeTime, pass } from './in-room.fixture';
import { question } from './question.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);
onFakeTime();

/** In the room, its camera turning until the test answers. */
async function turning() {
  const room = await inRoom();
  const other = question(room.cam);
  const turned = room.media.turnCamera();
  return { ...room, other, turned };
}

describe('a turn that fails', () => {
  it('brings the side before it back, and is never the teacher’s act', async () => {
    const { cam, staff, lost, other, turned } = await turning();
    other.refuse(held);
    await expect(turned).rejects.toThrow('held');
    await pass(60_000);
    expect(cam.open.mock.calls).toEqual([['environment'], ['user']]);
    expect(cam.own.isMuted).toBe(false);
    expect(staff).not.toHaveBeenCalled();
    expect(lost).not.toHaveBeenCalled();
  });
});

describe('the staff close a camera while it turns', () => {
  it('the side that opens afterwards is stopped, and the person is told who closed it', async () => {
    const { cam, staff, other, turned } = await turning();
    cam.mute();
    other.allow();
    await turned;
    expect(cam.own.isMuted).toBe(true);
    expect(cam.own.mediaStreamTrack.readyState).toBe('ended');
    expect(staff.mock.calls).toEqual([[{ source: 'camera' }]]);
  });

  it('a side that fails afterwards does not bring it back, and is no news', async () => {
    const { cam, other, turned } = await turning();
    cam.mute();
    other.refuse(held);
    await expect(turned).resolves.toBeUndefined();
    await pass(60_000);
    expect(cam.open).toHaveBeenCalledOnce();
    expect(cam.own.isMuted).toBe(true);
  });
});

describe('a phone’s page is left while the camera turns', () => {
  it('the camera is closed after the same 4 s, stays dark, and opens on the return', async () => {
    const { cam, staff, other, turned } = await turning();
    await away();
    expect(cam.own.isMuted).toBe(true);
    other.allow();
    await turned;
    await pass(0);
    expect(cam.own.isMuted).toBe(true);
    expect(cam.own.mediaStreamTrack.readyState).toBe('ended');
    await back();
    expect(cam.own.isMuted).toBe(false);
    expect(staff).not.toHaveBeenCalled();
  });

  it('a short look away leaves the turn alone: the side it left is no dead camera', async () => {
    const { cam, other, turned } = await turning();
    await away(1000);
    await back(5000);
    other.allow();
    await turned;
    await pass(60_000);
    expect(cam.open.mock.calls).toEqual([['environment']]);
    expect(cam.own.isMuted).toBe(false);
  });

  it('back before the turn has ended: the camera is asked for after it, and is on in the end', async () => {
    const { cam, other, turned, lost } = await turning();
    await away();
    await back(500);
    expect(cam.open).toHaveBeenCalledOnce();
    other.allow();
    await turned;
    await pass(60_000);
    expect(cam.own.isMuted).toBe(false);
    expect(cam.own.mediaStreamTrack.readyState).toBe('live');
    expect(lost).not.toHaveBeenCalled();
  });
});
