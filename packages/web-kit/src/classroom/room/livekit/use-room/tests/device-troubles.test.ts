import { act, renderHook } from '@testing-library/react';
import type { RoomJoinResult } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MediaFailure, RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';
import { flush, traceLines } from './join-clients.fixture';

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};
const held = new DOMException('Front camera of Maryam', 'NotReadableError');
const denied = new DOMException('no', 'NotAllowedError');
const lines = traceLines();

async function inRoom(
  failures: MediaFailure[] = [],
  snap: Partial<RoomSnapshot> = {},
  connect?: () => Promise<void>,
) {
  const client = fakeClient({ micOn: false, camOn: false, ...snap }, failures);
  if (connect) client.connect.mockImplementation(connect);
  const make = () => client;
  const { result } = renderHook(() => useRoom(JOIN, make));
  await flush();
  const press = (job: (room: typeof result.current) => void) =>
    act(async () => job(result.current));
  return { client, result, press };
}

describe('useRoom: a camera or microphone in trouble', () => {
  it('names what did not open at the join, each by its own reason, and traces it', async () => {
    const { result } = await inRoom([
      { device: 'mic', error: denied },
      { device: 'cam', error: held },
    ]);
    expect(result.current.troubles).toEqual([
      { device: 'mic', kind: 'denied' },
      { device: 'cam', kind: 'busy' },
    ]);
    await flush();
    expect(lines()).toEqual([
      'microphone_failed:NotAllowedError',
      'camera_failed:NotReadableError',
    ]);
  });

  it('names a held camera while the microphone’s question still keeps the join waiting', async () => {
    const { client, result } = await inRoom([], {}, () => new Promise(() => undefined));
    act(() => client.fail({ device: 'cam', error: held }));
    expect(result.current.troubles).toEqual([{ device: 'cam', kind: 'busy' }]);
    await flush();
    expect(lines()).toEqual(['camera_failed:NotReadableError']);
  });

  it('names the microphone first, whichever was known first', async () => {
    const { client, result } = await inRoom();
    act(() => client.fail({ device: 'cam', error: held }));
    act(() => client.fail({ device: 'mic', error: denied }));
    expect(result.current.troubles.map(({ device }) => device)).toEqual(['mic', 'cam']);
  });

  it('forgets a device that is on again without a press, and only that one', async () => {
    const { client, result } = await inRoom();
    act(() => client.fail({ device: 'cam', error: held }));
    act(() => client.fail({ device: 'mic', error: denied }));
    act(() => client.push({ camOn: true }));
    expect(result.current.troubles).toEqual([{ device: 'mic', kind: 'denied' }]);
  });

  it('a refused press is told, and traced once however often it is pressed', async () => {
    const { client, result, press } = await inRoom();
    client.setCamera.mockRejectedValue(denied);
    await press((room) => room.toggleCamera());
    await press((room) => room.toggleCamera());
    await flush();
    expect(result.current.troubles).toEqual([{ device: 'cam', kind: 'denied' }]);
    expect(lines()).toEqual(['camera_failed:NotAllowedError']);
  });

  it('a device that stopped by itself is lost, traced with the error’s name alone', async () => {
    const { client, result } = await inRoom();
    act(() => client.lose({ device: 'cam', error: held }));
    await flush();
    expect(result.current.troubles).toEqual([{ device: 'cam', kind: 'lost' }]);
    expect(lines()).toEqual(['camera_lost:NotReadableError']);
  });

  it('one whose permission was taken back is refused: the browser’s steps help, not a retry', async () => {
    const { client, result } = await inRoom();
    act(() => client.lose({ device: 'cam', error: denied }));
    await flush();
    expect(result.current.troubles).toEqual([{ device: 'cam', kind: 'denied' }]);
    expect(lines()).toEqual(['camera_lost:NotAllowedError']);
  });

  it('«حاول مرة أخرى» presses only the troubled device, and its line goes once it is on', async () => {
    const { client, result, press } = await inRoom([{ device: 'cam', error: held }]);
    await press((room) => room.retryDevices());
    expect(client.setCamera).toHaveBeenCalledWith(true);
    expect(client.setMic).not.toHaveBeenCalled();
    expect(result.current.troubles).toEqual([]);
  });

  it('can be closed, and comes back with the next failure', async () => {
    const { client, result, press } = await inRoom([{ device: 'cam', error: held }]);
    await press((room) => room.closeTroubles());
    expect(result.current.troubles).toEqual([]);
    act(() => client.lose({ device: 'cam', error: held }));
    expect(result.current.troubles).toHaveLength(1);
  });
});

describe('useRoom: turning the camera', () => {
  it('asks the client to turn it', async () => {
    const { client, press } = await inRoom([], { camOn: true });
    await press((room) => room.turnCamera());
    expect(client.turnCamera).toHaveBeenCalledOnce();
  });

  it('says that it did not turn while the camera goes on as before', async () => {
    const { client, result, press } = await inRoom([], { camOn: true });
    client.turnCamera.mockRejectedValue(held);
    await press((room) => room.turnCamera());
    expect(result.current.notes).toEqual([t.classroom.error.cam_turn]);
    await flush();
    expect(lines()).toEqual(['camera_failed:NotReadableError']);
    expect(result.current.troubles).toEqual([]);
  });

  it('names the trouble when the camera went off with it', async () => {
    const { client, result, press } = await inRoom([], { camOn: true });
    client.turnCamera.mockImplementation(async () => {
      client.push({ camOn: false });
      throw held;
    });
    await press((room) => room.turnCamera());
    expect(result.current.notes).toEqual([]);
    expect(result.current.troubles).toEqual([{ device: 'cam', kind: 'busy' }]);
  });
});
