import { createNativeClient } from '../native-client';
import { fakeLivekit } from '../../fake-livekit';
import type { LiveKitNative } from '../../livekit-native';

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
