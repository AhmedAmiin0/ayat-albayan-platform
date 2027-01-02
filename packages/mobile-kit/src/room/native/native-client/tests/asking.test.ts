import { createNativeClient } from '../native-client';
import { fakeLivekit } from '../../fake-livekit';
import type { LiveKitNative } from '../../livekit-native';

test('the box that asks to share the screen is up until the phone has answered', async () => {
  const { lk, local } = fakeLivekit();
  const client = createNativeClient({ lk } as LiveKitNative);
  expect(client.asking()).toBe(false);
  let answer: () => void = () => undefined;
  local.setScreenShareEnabled.mockImplementationOnce(() => new Promise((done) => (answer = done)));
  const sharing = client.setScreenShare(true);
  expect(client.asking()).toBe(true);
  answer();
  await expect(sharing).resolves.toBe(true);
  expect(client.asking()).toBe(false);
  local.setScreenShareEnabled.mockRejectedValueOnce(new Error('denied'));
  await expect(client.setScreenShare(true)).resolves.toBe(false);
  expect(client.asking()).toBe(false);
});

test('stopping a share asks nothing', async () => {
  const { lk, local } = fakeLivekit();
  const client = createNativeClient({ lk } as LiveKitNative);
  local.setScreenShareEnabled.mockImplementationOnce(() => new Promise(() => undefined));
  void client.setScreenShare(false);
  expect(client.asking()).toBe(false);
});
