import { describe, expect, it, vi } from 'vitest';
import { away, back, held, inRoom, onFakeTime, pass, taken, WINDOWS } from './in-room.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);
onFakeTime();

describe('keepDevices: a device stops while the page is open', () => {
  it.each(['cam', 'mic'] as const)(
    '%s: tried again, then off and told, never the staff',
    async (device) => {
      const room = await inRoom(WINDOWS);
      room[device].open.mockRejectedValue(held);
      taken(room[device]);
      await pass(60_000);
      expect(room[device].own.isMuted).toBe(true);
      expect(room.lost.mock.calls).toEqual([[{ device, error: held }]]);
      expect(room.staff).not.toHaveBeenCalled();
    },
  );

  it('one that opens again is not told', async () => {
    const { cam, lost } = await inRoom(WINDOWS);
    taken(cam);
    await pass(60_000);
    expect(cam.own.isMuted).toBe(false);
    expect(lost).not.toHaveBeenCalled();
  });

  it('taken while the phone’s page is away: it waits for the return', async () => {
    const { cam } = await inRoom();
    await away(1000);
    taken(cam);
    await pass(60_000);
    expect(cam.open).not.toHaveBeenCalled();
    await back();
    expect(cam.own.isMuted).toBe(false);
  });

  it('a real staff mute is the staff’s, and nothing opens the device again', async () => {
    const { cam, staff, lost } = await inRoom();
    cam.mute();
    await pass(60_000);
    expect(staff.mock.calls).toEqual([[{ source: 'camera' }]]);
    expect(lost).not.toHaveBeenCalled();
    expect(cam.open).not.toHaveBeenCalled();
  });
});
