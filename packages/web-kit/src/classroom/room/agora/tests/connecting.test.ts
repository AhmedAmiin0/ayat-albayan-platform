import { ApiError } from '@ab/client-core';
import { describe, expect, it, vi } from 'vitest';
import { connectFailureText } from '@ab/web-kit/classroom/room/livekit/connect-failure';
import { openRoom } from '@ab/web-kit/classroom/room/agora/testing/agora-room.fixture';
import { sdkError, sdkModule } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';
import { FakeTrack } from '@ab/web-kit/classroom/room/agora/testing/fake-track';
import { t } from '@ab/web-kit/lib/i18n/i18n';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const fake = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return fake.sdkModule;
});

const MOVED = new ApiError(409, { code: 'room_moved' });
const never = () => new Promise<never>(() => undefined);

describe('entering an Agora room', () => {
  it('joins as a host, two picture sizes ready, then starts both devices', async () => {
    const { room, client, connect } = openRoom();
    const seen: string[] = [];
    room.subscribe(({ status, signalled }) => seen.push(`${status}:${String(signalled)}`));
    expect(await connect()).toEqual([]);
    expect(client.config).toEqual({ mode: 'live', codec: 'vp8', role: 'host' });
    expect(client.join).toHaveBeenCalledExactlyOnceWith('app-1', 'room-1', 'join-token', 1);
    const [twoSizes, join] = [client.enableDualStream, client.join].map(
      (step) => step.mock.invocationCallOrder[0] ?? 0,
    );
    expect(twoSizes).toBeLessThan(join ?? 0);
    expect(client.setLowStreamParameter).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ width: 320, height: 240 }),
    );
    expect(client.enableAudioVolumeIndicator).toHaveBeenCalledOnce();
    expect(room.snapshot()).toMatchObject({ status: 'connected', micOn: true, camOn: true });
    expect(seen).not.toContain('connected:false');
  });

  it('joins with one size where the browser cannot send two', async () => {
    const { client, connect } = openRoom();
    client.enableDualStream.mockRejectedValueOnce(sdkError('NOT_SUPPORTED'));
    await connect();
    expect(client.join).toHaveBeenCalledOnce();
  });

  it('is connected while the browser still asks about the microphone', async () => {
    const { room, connect } = openRoom();
    sdkModule.createMicrophoneAudioTrack.mockImplementationOnce(never);
    void connect();
    await vi.waitFor(() => expect(room.snapshot().status).toBe('connected'));
    expect(room.snapshot().micOn).toBe(false);
  });

  it('goes on without a device that could not start', async () => {
    const { room, connect } = openRoom();
    sdkModule.createCameraVideoTrack.mockRejectedValueOnce(sdkError('PERMISSION_DENIED'));
    const failures = await connect();
    expect(failures.map((x) => x.device)).toEqual(['cam']);
    expect(room.snapshot()).toMatchObject({ status: 'connected', micOn: true, camOn: false });
  });

  it('a join that fails is an error by Agora’s own code, still «connecting»', async () => {
    const { room, client, connect } = openRoom();
    client.join.mockRejectedValueOnce(sdkError('NETWORK_TIMEOUT'));
    const error: unknown = await connect().catch((cause: unknown) => cause);
    expect(error).toMatchObject({ reasonName: 'NETWORK_TIMEOUT' });
    const page = { url: '', pageProtocol: 'https:', side: 'staff', online: true } as const;
    expect(connectFailureText({ ...page, error })).toBe(t.classroom.error.server_unreachable);
    expect(room.snapshot().status).toBe('connecting');
  });

  it('a join refused because the room moved is a move, not an error', async () => {
    const { room, api, client, connect } = openRoom();
    client.join.mockRejectedValueOnce(sdkError('CAN_NOT_GET_GATEWAY_SERVER'));
    api.token.mockRejectedValueOnce(MOVED);
    expect(await connect()).toEqual([]);
    expect(room.snapshot().status).toBe('moved');
  });
});

describe('leaving an Agora room', () => {
  it('before it joins: it never joins', async () => {
    const { room, client, connect } = openRoom();
    const joining = connect();
    room.disconnect();
    expect(await joining).toEqual([]);
    expect(client.join).not.toHaveBeenCalled();
    expect(room.snapshot().status).toBe('ended');
  });

  it('while it joins, even too late to stop it: it leaves again', async () => {
    const { room, client, connect } = openRoom();
    let through: (uid: number) => void = () => undefined;
    client.join.mockReturnValueOnce(new Promise((resolve) => (through = resolve)));
    const joining = connect();
    await vi.waitFor(() => expect(client.join).toHaveBeenCalledOnce());
    room.disconnect();
    through(1);
    expect(await joining).toEqual([]);
    expect(client.leave).toHaveBeenCalledTimes(2);
    expect(client.publish).not.toHaveBeenCalled();
  });

  it('while the browser still asks about the microphone: the camera never opens', async () => {
    const { room, connect } = openRoom();
    let answer: (track: FakeTrack) => void = () => undefined;
    const prompt = new Promise<FakeTrack>((resolve) => {
      answer = resolve;
    });
    sdkModule.createMicrophoneAudioTrack.mockReturnValueOnce(prompt);
    const joining = connect();
    await vi.waitFor(() => expect(sdkModule.createMicrophoneAudioTrack).toHaveBeenCalledOnce());
    room.disconnect();
    const late = new FakeTrack('mic');
    answer(late);
    await joining;
    expect(late.closed).toBe(true);
    expect(sdkModule.createCameraVideoTrack).not.toHaveBeenCalled();
  });

  it('after: every track is closed, both clients leave, twice is once', async () => {
    const { room, client, connect } = openRoom();
    await connect();
    await room.setShare(true);
    room.disconnect();
    room.disconnect();
    const tracks = client.publish.mock.calls.map(([track]) => track.closed);
    expect(tracks).toEqual([true, true]);
    expect(client.leave).toHaveBeenCalledOnce();
    expect(room.snapshot()).toMatchObject({ status: 'ended', micOn: false, shareOn: false });
  });
});
