import { JOIN, joinedWithCamera, moment } from './camera-kit';

afterEach(() => jest.restoreAllMocks());

test('each switch opens the other side, and the room knows which one it shows', async () => {
  const { client, camera } = await joinedWithCamera();
  expect(client.snapshot().front).toBe(true);
  await expect(client.switchCamera()).resolves.toBe('done');
  expect(client.snapshot().front).toBe(false);
  await expect(client.switchCamera()).resolves.toBe('done');
  expect(client.snapshot().front).toBe(true);
  expect(camera.opened).toEqual(['user', 'environment', 'user']);
  expect(camera.running()).toEqual(['t3']);
});

test('the mirror turns with the picture, before LiveKit has settled the sending', async () => {
  const { client, track } = await joinedWithCamera();
  let settle: () => void = () => undefined;
  const sender = {
    replaceTrack: () => Promise.resolve(),
    getParameters: () => ({ encodings: [{ active: true }] }),
    setParameters: () => new Promise<void>((done) => (settle = done)),
  };
  Object.assign(track, { publishOptions: { simulcast: false }, sender });
  const shown: boolean[] = [];
  client.subscribe(() => shown.push(client.snapshot().front));
  const switching = client.switchCamera();
  await new Promise((done) => setTimeout(done, 20));
  expect(shown).toEqual([false]);
  settle();
  await switching;
});

test('a phone with the front camera alone stays mirrored', async () => {
  const { client, camera } = await joinedWithCamera();
  camera.frontOnly();
  await client.switchCamera();
  expect(client.snapshot().front).toBe(true);
});

test('the other side does not open: back to the side before', async () => {
  const { client, camera } = await joinedWithCamera();
  camera.failNext(1);
  await expect(client.switchCamera()).resolves.toBe('done');
  expect(camera.opened).toEqual(['user', 'environment', 'user']);
  expect(camera.running()).toEqual(['t3']);
  expect(client.snapshot().front).toBe(true);
});

test('neither side opens: the switch tells that the camera is lost', async () => {
  const { client, camera } = await joinedWithCamera();
  camera.failNext(2);
  await expect(client.switchCamera()).resolves.toBe('failed');
  expect(camera.running()).toEqual([]);
});

test('turned off while the other side fails to open: the side before is not opened again', async () => {
  const { client, camera } = await joinedWithCamera();
  camera.failNext(1);
  const open = camera.hold();
  const switching = client.switchCamera();
  await moment();
  const off = client.setCamera(false);
  open();
  await expect(Promise.all([switching, off])).resolves.toEqual(['done', 'done']);
  expect(camera.opened).toEqual(['user', 'environment']);
  expect(camera.running()).toEqual([]);
  expect(client.snapshot().camOn).toBe(false);
});

test.each([
  ['left', 'disconnect'],
  ['closed', 'close'],
] as const)('%s while the other side fails to open: no camera runs on', async (_, end) => {
  const { client, camera, track } = await joinedWithCamera();
  camera.failNext(1);
  const open = camera.hold();
  const switching = client.switchCamera();
  await moment();
  client[end]();
  // What LiveKit does with the room's own tracks once it has left.
  track.stop();
  open();
  await expect(switching).resolves.toBe('done');
  expect(camera.opened).toEqual(['user', 'environment']);
  expect(camera.running()).toEqual([]);
});

test('the back camera, turned off and on: the same side, and still not mirrored', async () => {
  const { client, camera } = await joinedWithCamera();
  await client.switchCamera();
  await client.setCamera(false);
  expect(camera.running()).toEqual([]);
  await expect(client.setCamera(true)).resolves.toBe('done');
  expect(camera.opened).toEqual(['user', 'environment', 'environment']);
  expect(client.snapshot().front).toBe(false);
});

test('the room over while the back camera showed: the next one starts in front', async () => {
  const { lk, client, room } = await joinedWithCamera();
  await client.switchCamera();
  // LiveKit lets go of the room's own tracks before it tells that the room is over.
  room.localParticipant.trackPublications.clear();
  room.emit(lk.RoomEvent.Disconnected);
  expect(client.snapshot()).toMatchObject({ status: 'dropped', front: true });
  const open = jest.spyOn(room.localParticipant, 'setCameraEnabled').mockResolvedValue(undefined);
  await client.connect(JOIN, { mic: false, cam: true });
  expect(open.mock.calls[0]?.[1]).toEqual({ facingMode: 'user' });
});
