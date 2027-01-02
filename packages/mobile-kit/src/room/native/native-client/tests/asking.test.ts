import { joinedWithCamera, moment } from './camera-kit';

afterEach(() => jest.restoreAllMocks());

test('the box that asks to share the screen is up until the phone has answered', async () => {
  const { client, camera } = await joinedWithCamera();
  expect(client.asking()).toBeNull();
  const answer = camera.screenBox();
  const sharing = client.setScreenShare(true);
  const box = client.asking();
  expect(box).not.toBeNull();
  answer('refused');
  await expect(box).rejects.toBeTruthy();
  expect(client.asking()).toBeNull();
  await expect(sharing).resolves.toBe(false);
});

test('answered with yes: the box is gone while LiveKit still sends the screen', async () => {
  const { client, camera, room } = await joinedWithCamera();
  const publish = jest.spyOn(room.localParticipant, 'publishTrack');
  publish.mockImplementation(() => new Promise(() => undefined));
  const answer = camera.screenBox();
  void client.setScreenShare(true);
  const box = client.asking();
  answer('allowed');
  await expect(box).resolves.toHaveLength(1);
  await moment();
  expect(publish).toHaveBeenCalledTimes(1);
  expect(client.asking()).toBeNull();
});

test('stopping a share asks nothing', async () => {
  const { client } = await joinedWithCamera();
  const stopped = client.setScreenShare(false);
  expect(client.asking()).toBeNull();
  await expect(stopped).resolves.toBe(true);
});
