import { createNativeClient } from '../native-client';
import { fakeLivekit } from '../../fake-livekit';
import type { LiveKitNative } from '../../livekit-native';

const setup = () => {
  const f = fakeLivekit();
  const client = createNativeClient({ lk: f.lk } as LiveKitNative);
  return { ...f, client };
};

test('the screen goes on and off through the local participant (docs/78 Part 3)', async () => {
  const { client, local } = setup();
  const seen = jest.fn();
  client.subscribe(seen);
  expect(await client.setScreenShare(true)).toBe(true);
  expect(local.setScreenShareEnabled).toHaveBeenCalledWith(true);
  expect(await client.setScreenShare(false)).toBe(true);
  expect(local.setScreenShareEnabled).toHaveBeenLastCalledWith(false);
  expect(seen).toHaveBeenCalledTimes(2);
});

test('the system dialog refused: false, never a thrown tap', async () => {
  const { client, local } = setup();
  local.setScreenShareEnabled.mockRejectedValueOnce(new Error('Permission denied'));
  expect(await client.setScreenShare(true)).toBe(false);
});

test('a staff grant or revoke reaches the snapshot', () => {
  const { client, local, emit } = setup();
  local.metadata = '{"role":"guest"}';
  emit('ParticipantPermissionsChanged');
  expect(client.snapshot().shareAllowed).toBe(false);
  local.permissions = { canPublish: true, canPublishSources: [1, 2, 3] };
  emit('ParticipantPermissionsChanged');
  expect(client.snapshot().shareAllowed).toBe(true);
});
