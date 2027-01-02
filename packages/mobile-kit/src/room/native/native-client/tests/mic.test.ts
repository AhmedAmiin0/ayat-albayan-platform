import { createNativeClient } from '../native-client';
import { fakeLivekit } from '../../fake-livekit';
import type { RoomClient } from '../../../model/room-types';
import type { LiveKitNative } from '../../livekit-native';

const JOIN = { url: 'wss://lk', token: 't', role: 'teacher', chat: true } as const;
const setup = () => {
  const f = fakeLivekit();
  const client = createNativeClient({ lk: f.lk } as LiveKitNative);
  return { ...f, client };
};

/** The WebRTC fork rejects with a plain object, not an Error. */
const refusal = { name: 'SecurityError', message: 'Permission denied.' };

test('joining tells how the microphone went, and never fails for it', async () => {
  const { client, local } = setup();
  await expect(client.connect(JOIN, { mic: true, cam: false })).resolves.toEqual({
    mic: 'done',
    cam: 'done',
  });
  local.setMicrophoneEnabled.mockRejectedValueOnce(refusal);
  await expect(client.connect(JOIN, { mic: true, cam: false })).resolves.toMatchObject({
    mic: 'refused',
  });
  local.setMicrophoneEnabled.mockRejectedValueOnce(new Error('publish timed out'));
  await expect(client.connect(JOIN, { mic: true, cam: false })).resolves.toMatchObject({
    mic: 'failed',
  });
  expect(client.snapshot().status).toBe('connected');
  expect(local.setCameraEnabled).not.toHaveBeenCalled();
});

test('joining with the microphone off never touches it', async () => {
  const { client, local } = setup();
  await expect(client.connect(JOIN, { mic: false, cam: false })).resolves.toMatchObject({
    mic: 'done',
  });
  expect(local.setMicrophoneEnabled).not.toHaveBeenCalled();
});

test.each([
  [refusal, 'refused'],
  [Object.assign(new Error('x'), { name: 'NotAllowedError' }), 'refused'],
  [new Error('busy'), 'failed'],
  [undefined, 'failed'],
] as const)('the button: a rejection (%p) is told as %s', async (error, turn) => {
  const { client, local } = setup();
  local.setMicrophoneEnabled.mockRejectedValueOnce(error);
  await expect(client.setMic(true)).resolves.toBe(turn);
});

test('LiveKit answers without an error but the microphone stays off: failed, not done', async () => {
  const { client, local } = setup();
  local.setMicrophoneEnabled.mockResolvedValueOnce(undefined);
  await expect(client.setMic(true)).resolves.toBe('failed');
});

test('turning it off is done', async () => {
  const { client } = setup();
  await client.setMic(true);
  await expect(client.setMic(false)).resolves.toBe('done');
});

test.each([
  ['the screen is gone', (c: RoomClient) => c.close()],
  ['one left', (c: RoomClient) => c.disconnect()],
])('%s: no microphone or camera opens any more', async (_, end) => {
  const { client, local } = setup();
  await client.connect(JOIN, { mic: false, cam: false });
  end(client);
  await expect(client.setMic(true)).resolves.toBe('failed');
  await client.setCamera(true);
  expect(local.setMicrophoneEnabled).not.toHaveBeenCalled();
  expect(local.setCameraEnabled).not.toHaveBeenCalled();
});

test('dropped: nothing opens either, until a new join', async () => {
  const { client, local, emit } = setup();
  await client.connect(JOIN, { mic: false, cam: false });
  emit('Disconnected');
  await expect(client.setMic(true)).resolves.toBe('failed');
  expect(local.setMicrophoneEnabled).not.toHaveBeenCalled();
  client.disconnect();
  await client.connect(JOIN, { mic: false, cam: false });
  await expect(client.setMic(true)).resolves.toBe('done');
});
