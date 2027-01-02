import { act, renderHook } from '@testing-library/react';
import type { RoomJoinResult } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';
import { flush } from './join-clients.fixture';

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};

/** In the room with both devices on, then the staff close both, the camera first. */
async function closedByStaff() {
  const client = fakeClient({ micOn: true, camOn: true });
  const make = () => client;
  const { result } = renderHook(() => useRoom(JOIN, make));
  await flush();
  act(() => client.moderate({ source: 'camera' }));
  act(() => client.moderate({ source: 'microphone' }));
  act(() => client.push({ micOn: false, camOn: false }));
  return { client, result };
}

describe('useRoom: a device the staff closed', () => {
  it('is named until it is on again, the microphone first', async () => {
    const { client, result } = await closedByStaff();
    expect(result.current.staffClosed).toEqual(['mic', 'cam']);
    act(() => client.push({ camOn: true }));
    expect(result.current.staffClosed).toEqual(['mic']);
    act(() => client.push({ camOn: false }));
    expect(result.current.staffClosed).toEqual(['mic']);
  });

  it('is no trouble of the device: nothing to try again', async () => {
    const { client, result } = await closedByStaff();
    act(() => result.current.retryDevices());
    expect(result.current.troubles).toEqual([]);
    expect(client.setCamera).not.toHaveBeenCalled();
  });

  it('goes with a press on its button, or when it is put away', async () => {
    const { result } = await closedByStaff();
    await act(async () => result.current.toggleCamera());
    expect(result.current.staffClosed).toEqual(['mic']);
    act(() => result.current.forgetStaffClosed('mic'));
    expect(result.current.staffClosed).toEqual([]);
  });
});
