import { JOIN, joinedWithCamera } from './camera-kit';

// A full reconnect, as LiveKit runs it: its own republishAllTracks over the fake camera; only the
// sending is a fake.

afterEach(() => jest.restoreAllMocks());

type Joined = Awaited<ReturnType<typeof joinedWithCamera>>;
type Sending = (at: Joined) => Promise<void>;

const sent: Sending = ({ send }) => Promise.resolve().then(send);
const notSent: Sending = () => Promise.reject(new Error('publish timed out'));

/** Something changed that the grid shows, here with the camera out of the room. */
const drawnAnew = ({ lk, room }: Joined) => room.emit(lk.RoomEvent.ActiveSpeakersChanged, []);

const begins = ({ lk, room }: Joined) => room.emit(lk.RoomEvent.Reconnecting);

async function ends(at: Joined, sending: Sending) {
  const { lk, room } = at;
  const publishOrRepublishTrack = () => {
    drawnAnew(at);
    return sending(at);
  };
  Object.assign(room.localParticipant, { publishOrRepublishTrack });
  // LiveKit writes what failed here to its log and goes on.
  await room.localParticipant.republishAllTracks().catch(() => undefined);
  room.emit(lk.RoomEvent.Reconnected);
}

test('a camera that LiveKit cannot open again is told as lost', async () => {
  const at = await joinedWithCamera();
  begins(at);
  at.camera.failNext(1);
  await ends(at, sent);
  expect(at.client.snapshot()).toMatchObject({ status: 'connected', camOn: false, camLost: true });
  expect(at.camera.running()).toEqual([]);
});

test('one it opens but cannot send is lost too, and does not run on unseen', async () => {
  const at = await joinedWithCamera();
  begins(at);
  await ends(at, notSent);
  expect(at.client.snapshot()).toMatchObject({ camOn: false, camLost: true });
  expect(at.camera.opened).toHaveLength(2);
  expect(at.camera.running()).toEqual([]);
});

test('one that comes back is not lost, and not while LiveKit still works on it', async () => {
  const at = await joinedWithCamera();
  const seen: boolean[] = [];
  at.client.subscribe(() => seen.push(at.client.snapshot().camLost));
  begins(at);
  await ends(at, sent);
  expect(at.client.snapshot()).toMatchObject({ status: 'connected', camOn: true, camLost: false });
  expect(at.camera.running()).toEqual(['t2']);
  expect(seen).not.toContain(true);
});

test.each([
  ['before', (at: Joined) => at.client.setCamera(false).then(() => begins(at))],
  ['meanwhile', (at: Joined) => Promise.resolve(begins(at)).then(() => at.client.setCamera(false))],
])('turned off %s: not missed, though it is not sent again', async (_, turnOff) => {
  const at = await joinedWithCamera();
  await turnOff(at);
  await ends(at, notSent);
  expect(at.client.snapshot()).toMatchObject({ camOn: false, camLost: false });
});

test('lost once and on again: the next reconnect starts afresh', async () => {
  const at = await joinedWithCamera();
  begins(at);
  await ends(at, notSent);
  at.send();
  const seen: boolean[] = [];
  at.client.subscribe(() => seen.push(at.client.snapshot().camLost));
  begins(at);
  await ends(at, sent);
  expect(at.client.snapshot()).toMatchObject({ camOn: true, camLost: false });
  expect(seen).not.toContain(true);
});

test('on again, or in the next room, it is no longer lost', async () => {
  const at = await joinedWithCamera();
  begins(at);
  await ends(at, notSent);
  at.send();
  drawnAnew(at);
  expect(at.client.snapshot()).toMatchObject({ camOn: true, camLost: false });
  at.room.localParticipant.trackPublications.clear();
  at.room.emit(at.lk.RoomEvent.Disconnected);
  await at.client.connect(JOIN, { mic: false, cam: false });
  expect(at.client.snapshot()).toMatchObject({ status: 'connected', camLost: false });
});
