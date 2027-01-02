import { joinedWithCamera } from './camera-kit';

afterEach(() => jest.restoreAllMocks());

const moment = () => new Promise((done) => setTimeout(done, 20));

test('the camera is let go and opened again, once, on the same side', async () => {
  const { client, camera } = await joinedWithCamera();
  await expect(client.reviveCamera()).resolves.toBe('done');
  expect(camera.opened).toEqual(['user', 'user']);
  expect(camera.running()).toEqual(['t2']);
  await client.switchCamera();
  await expect(client.reviveCamera()).resolves.toBe('done');
  expect(camera.opened).toEqual(['user', 'user', 'environment', 'environment']);
  expect(client.snapshot()).toMatchObject({ camOn: true, front: false });
});

test('a camera that is off, or was never opened, stays so', async () => {
  const { client, camera, room } = await joinedWithCamera();
  await client.setCamera(false);
  await expect(client.reviveCamera()).resolves.toBe('done');
  room.localParticipant.trackPublications.clear();
  await expect(client.reviveCamera()).resolves.toBe('done');
  expect(camera.opened).toEqual(['user']);
});

test('not opened at the first try: one more, and then it is told as failed', async () => {
  const { client, camera } = await joinedWithCamera();
  camera.failNext(1);
  await expect(client.reviveCamera()).resolves.toBe('done');
  expect(camera.running()).toEqual(['t3']);
  camera.failNext(2);
  await expect(client.reviveCamera()).resolves.toBe('failed');
  expect(camera.opened).toHaveLength(5);
  expect(camera.running()).toEqual([]);
});

test('lost, turned off and pressed again: it opens on its side', async () => {
  const { client, camera } = await joinedWithCamera();
  await client.switchCamera();
  camera.failNext(2);
  await client.reviveCamera();
  await expect(client.setCamera(false)).resolves.toBe('done');
  expect(client.snapshot().camOn).toBe(false);
  await expect(client.setCamera(true)).resolves.toBe('done');
  expect(camera.opened.at(-1)).toBe('environment');
  expect(client.snapshot()).toMatchObject({ camOn: true, front: false });
});

test('while LiveKit reconnects it waits, as LiveKit may open the camera itself', async () => {
  const { lk, client, camera, room, track } = await joinedWithCamera();
  room.emit(lk.RoomEvent.Reconnecting);
  const revived = client.reviveCamera();
  await moment();
  expect(camera.opened).toEqual(['user']);
  room.emit(lk.RoomEvent.Reconnected);
  await expect(revived).resolves.toBe('done');
  expect(camera.opened).toEqual(['user', 'user']);
  room.emit(lk.RoomEvent.Reconnecting);
  const again = client.reviveCamera();
  await track.restartTrack();
  room.emit(lk.RoomEvent.Reconnected);
  await expect(again).resolves.toBe('done');
  expect(camera.opened).toEqual(['user', 'user', 'user']);
});

test.each([
  ['left', 'disconnect'],
  ['closed', 'close'],
] as const)('%s while it waits or opens: no camera is left running', async (_, end) => {
  const { lk, client, camera, room, track } = await joinedWithCamera();
  const open = camera.hold();
  const opening = client.reviveCamera();
  await moment();
  client[end]();
  // What LiveKit does with the room's own tracks once it has left.
  track.stop();
  open();
  await expect(opening).resolves.toBe('done');
  expect(camera.running()).toEqual([]);
  room.emit(lk.RoomEvent.Reconnecting);
  const waiting = client.reviveCamera();
  room.emit(lk.RoomEvent.Disconnected);
  await expect(waiting).resolves.toBe('done');
  expect(camera.opened).toHaveLength(2);
});

test('turned off by hand while it opens: nothing runs and it stays off', async () => {
  const { client, camera } = await joinedWithCamera();
  const open = camera.hold();
  const opening = client.reviveCamera();
  await moment();
  const off = client.setCamera(false);
  open();
  await Promise.all([opening, off]);
  expect(camera.running()).toEqual([]);
  expect(client.snapshot().camOn).toBe(false);
});
