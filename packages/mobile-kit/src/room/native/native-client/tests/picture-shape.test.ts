import { cameraInfo, joinedWithCamera } from './camera-kit';

afterEach(() => jest.restoreAllMocks());

/** Somebody else's camera as the server tells of it, by LiveKit's own publication. */
async function hers(told: object) {
  const { lk, room, client } = await joinedWithCamera();
  const her = new lk.RemoteParticipant(room.engine.client, 'PA_her', 'her');
  const info = cameraInfo({ sid: 'TR_her', width: 1280, height: 720, ...told });
  const publication = new lk.RemoteTrackPublication(lk.Track.Kind.Video, info, true);
  her.trackPublications.set(publication.trackSid, publication);
  room.remoteParticipants.set(her.identity, her);
  room.emit(lk.RoomEvent.ActiveSpeakersChanged, []);
  return client.snapshot().tiles.find((tile) => tile.identity === 'her')?.ratio;
}

test('the size a laptop tells is the shape of its picture', async () => {
  await expect(hers({})).resolves.toBeCloseTo(16 / 9);
});

test('the same size from one of our apps is an upright picture', async () => {
  await expect(hers({ name: 'camera-upright' })).resolves.toBeCloseTo(9 / 16);
});
