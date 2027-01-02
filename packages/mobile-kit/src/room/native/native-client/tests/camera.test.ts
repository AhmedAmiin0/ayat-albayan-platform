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

test.each([
  [refusal, 'refused'],
  [new Error('busy'), 'failed'],
] as const)('the camera button: a rejection (%p) is told as %s', async (error, turn) => {
  const { client, local } = setup();
  local.setCameraEnabled.mockRejectedValueOnce(error);
  await expect(client.setCamera(true)).resolves.toBe(turn);
});

test('a camera that turns on or off is done', async () => {
  const { client } = setup();
  await expect(client.setCamera(true)).resolves.toBe('done');
  await expect(client.setCamera(false)).resolves.toBe('done');
});

test('LiveKit answers without an error but the camera stays off: failed, not done', async () => {
  const { client, local } = setup();
  local.setCameraEnabled.mockResolvedValueOnce(undefined);
  await expect(client.setCamera(true)).resolves.toBe('failed');
});

test.each([
  [undefined, 'done'],
  [refusal, 'refused'],
  [new Error('publish timed out'), 'failed'],
] as const)('joining tells how the camera went (%p → %s), and never fails for it', async (...c) => {
  const [error, turn] = c;
  const { client, local } = setup();
  if (error) local.setCameraEnabled.mockRejectedValueOnce(error);
  const joined = client.connect(JOIN, { mic: false, cam: true });
  await expect(joined).resolves.toEqual({ mic: 'done', cam: turn });
  expect(client.snapshot().status).toBe('connected');
});
