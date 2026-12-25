import { createNativeClient } from '../native-client';
import { fakeLivekit } from '../../fake-livekit';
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
  await expect(client.connect(JOIN, { mic: true, cam: false })).resolves.toBe('done');
  local.setMicrophoneEnabled.mockRejectedValueOnce(refusal);
  await expect(client.connect(JOIN, { mic: true, cam: false })).resolves.toBe('refused');
  local.setMicrophoneEnabled.mockRejectedValueOnce(new Error('publish timed out'));
  await expect(client.connect(JOIN, { mic: true, cam: false })).resolves.toBe('failed');
  expect(client.snapshot().status).toBe('connected');
});

test('joining with the microphone off never touches it', async () => {
  const { client, local } = setup();
  await expect(client.connect(JOIN, { mic: false, cam: false })).resolves.toBe('done');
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
