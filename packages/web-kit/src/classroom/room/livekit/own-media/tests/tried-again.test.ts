import { describe, expect, it, vi } from 'vitest';
import { away, back, denied, held, inRoom, onFakeTime, pass } from './in-room.fixture';
import { question } from './question.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);
onFakeTime();

describe('keepDevices: a camera that does not open on the return', () => {
  it('a camera still held is tried twice more, then it stays off and is told once', async () => {
    const { cam, lost } = await inRoom();
    await away();
    cam.open.mockRejectedValue(held);
    await back(60_000);
    expect(cam.open).toHaveBeenCalledTimes(3);
    expect(cam.own.isMuted).toBe(true);
    expect(lost.mock.calls).toEqual([[{ device: 'cam', error: held }]]);
  });

  it('one let go meanwhile opens on the second try, and nothing is told', async () => {
    const { cam, lost } = await inRoom();
    await away();
    cam.open.mockRejectedValueOnce(held);
    await back(60_000);
    expect(cam.open).toHaveBeenCalledTimes(2);
    expect(cam.own.isMuted).toBe(false);
    expect(lost).not.toHaveBeenCalled();
  });

  it('a refused camera is not asked for again and again', async () => {
    const { cam, lost } = await inRoom();
    await away();
    cam.open.mockRejectedValue(denied);
    await back(60_000);
    expect(cam.open).toHaveBeenCalledOnce();
    expect(lost).toHaveBeenCalledOnce();
  });

  it('a press during the tries wins: closed stays closed, opened is opened once', async () => {
    const { media, cam, lost } = await inRoom();
    await away();
    cam.open.mockRejectedValue(held);
    await back(1000);
    await media.press('cam', false);
    const asked = cam.open.mock.calls.length;
    await pass(60_000);
    expect(cam.open).toHaveBeenCalledTimes(asked);
    expect(lost).not.toHaveBeenCalled();
  });

  it('left again during the tries: they wait for the next return', async () => {
    const { cam, lost } = await inRoom();
    await away();
    cam.open.mockRejectedValue(held);
    await back(1000);
    const asked = cam.open.mock.calls.length;
    await away(60_000);
    expect(cam.open).toHaveBeenCalledTimes(asked);
    cam.open.mockResolvedValue(undefined);
    await back(60_000);
    expect(cam.own.isMuted).toBe(false);
    expect(lost).not.toHaveBeenCalled();
  });

  it('left again while a try still waits for its answer: that refusal counts for nothing', async () => {
    const { cam, lost } = await inRoom();
    await away();
    const asked = question(cam);
    await back();
    await away(1000);
    asked.refuse(denied);
    await pass(0);
    await back(60_000);
    expect(lost).not.toHaveBeenCalled();
    expect(cam.own.isMuted).toBe(false);
  });
});
