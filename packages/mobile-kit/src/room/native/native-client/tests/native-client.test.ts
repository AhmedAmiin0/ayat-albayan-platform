import { Dimensions } from 'react-native';
import { createNativeClient } from '../native-client';
import { fakeLivekit, fakeParticipant } from '../../fake-livekit';
import type { LiveKitNative } from '../../livekit-native';

const JOIN = { url: 'wss://lk', token: 't', role: 'teacher', chat: true } as const;
/** Told to the others, as LiveKit hears the size of a sensor that lies in the phone. */
const UPRIGHT = { name: 'camera-upright' };
const setup = () => {
  const f = fakeLivekit();
  const client = createNativeClient({ lk: f.lk } as LiveKitNative);
  return { ...f, client };
};

test('connect, then the wished devices; a refused camera never fails the join', async () => {
  const { client, room, local } = setup();
  local.setCameraEnabled.mockRejectedValueOnce(new Error('NotAllowedError'));
  await client.connect(JOIN, { mic: true, cam: true });
  expect(room.connect).toHaveBeenCalledWith('wss://lk', 't');
  expect(local.setMicrophoneEnabled).toHaveBeenCalledWith(true);
  expect(local.setCameraEnabled).toHaveBeenCalledWith(true, { facingMode: 'user' }, UPRIGHT);
  expect(client.snapshot().status).toBe('connected');
});

test('events rebuild the tiles and reach the listeners; reconnecting and back', async () => {
  const { client, room, emit } = setup();
  const seen = jest.fn();
  const off = client.subscribe(seen);
  room.remoteParticipants.set('t1', fakeParticipant('t1'));
  emit('ParticipantConnected');
  expect(client.snapshot().tiles.map((x) => x.key)).toEqual(['me:camera', 't1:camera']);
  emit('Reconnecting');
  expect(client.snapshot().status).toBe('reconnecting');
  emit('Reconnected');
  expect(client.snapshot().status).toBe('connected');
  expect(seen).toHaveBeenCalledTimes(3);
  off();
  emit('TrackMuted');
  expect(seen).toHaveBeenCalledTimes(3);
});

test.each([
  [2, 'duplicate'],
  [4, 'removed'],
  // DeleteRoom: end for everyone or the max-duration job (meeting_max_minutes).
  [5, 'ended'],
  [10, 'ended'],
  // The network or a server restart: dropped, with a rejoin offer.
  [3, 'dropped'],
  [undefined, 'dropped'],
] as const)('a disconnect (reason %s) closes as %s', (reason, status) => {
  const { client, emit } = setup();
  emit('Disconnected', reason);
  expect(client.snapshot().status).toBe(status);
});

test('mic and camera go to the local participant, the camera on its side; disconnect leaves', async () => {
  const { client, room, local } = setup();
  await client.setMic(false);
  expect(local.setMicrophoneEnabled).toHaveBeenCalledWith(false);
  await client.setCamera(true);
  expect(local.setCameraEnabled).toHaveBeenLastCalledWith(true, { facingMode: 'user' }, UPRIGHT);
  const mediaStreamTrack = { getSettings: () => ({ facingMode: 'environment' }) };
  local.pubs.set('camera', { videoTrack: { mediaStreamTrack } });
  await client.setCamera(true);
  const back = { facingMode: 'environment' };
  expect(local.setCameraEnabled).toHaveBeenLastCalledWith(true, back, UPRIGHT);
  client.disconnect();
  expect(room.disconnect).toHaveBeenCalled();
});

test('on a tablet turned on its side the picture is as wide as LiveKit hears it', async () => {
  const lying = { width: 1280, height: 800, scale: 2, fontScale: 1 };
  const half = { ...lying, width: 400 };
  jest.spyOn(Dimensions, 'get').mockImplementation((of) => (of === 'screen' ? lying : half));
  const { client, local } = setup();
  await client.setCamera(true);
  expect(local.setCameraEnabled).toHaveBeenCalledWith(true, { facingMode: 'user' }, {});
});

test('no camera published: the switch opens none and stays in front', async () => {
  const { client, local } = setup();
  await expect(client.switchCamera()).resolves.toBe('done');
  expect(local.setCameraEnabled).not.toHaveBeenCalled();
  expect(client.snapshot().front).toBe(true);
});

test('dropped while joining (#bug): the join fails instead of going live on a dead room', async () => {
  const { client, local, emit } = setup();
  local.setMicrophoneEnabled.mockImplementationOnce(async () => emit('Disconnected', 3));
  await expect(client.connect(JOIN, { mic: true, cam: false })).rejects.toThrow('dropped');
  expect(client.snapshot().status).toBe('dropped');
});

test('a rejoin after an ended room starts afresh; the recording follows LiveKit', async () => {
  const { client, room, emit } = setup();
  emit('Disconnected', 3);
  await client.connect(JOIN, { mic: false, cam: false });
  expect(client.snapshot().status).toBe('connected');
  room.isRecording = true;
  emit('RecordingStatusChanged');
  expect(client.snapshot().recording).toBe(true);
});

test("after the join, LiveKit's own leave (a reconnect) no longer closes the room", async () => {
  const { client, room } = setup();
  await client.connect(JOIN, { mic: false, cam: false });
  await room.engine.client.sendLeave();
  expect(room.engine.client.onLeave).toBeUndefined();
});
