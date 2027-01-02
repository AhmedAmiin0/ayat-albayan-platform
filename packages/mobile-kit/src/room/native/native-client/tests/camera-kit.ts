import type { LiveKitNative } from '../../livekit-native';
import { createNativeClient } from '../native-client';
import { phoneWithCamera } from './phone-camera';

export const JOIN = { url: 'wss://lk', token: 't', role: 'teacher', chat: true } as const;
type Lk = ReturnType<typeof phoneWithCamera>['lk'];
type Publication = InstanceType<Lk['LocalTrackPublication']>;
type PublicationInfo = ConstructorParameters<Lk['LocalTrackPublication']>[1];

/** What the server tells of a camera; 1 is LiveKit's own number for one. */
export const cameraInfo = (told: object = {}) => {
  const info: unknown = { sid: 'TR_cam', name: '', source: 1, mimeType: 'video/vp8', ...told };
  return info as PublicationInfo;
};

/** Long enough for an opening to reach the phone. */
export const moment = () => new Promise((done) => setTimeout(done, 20));

const published = (lk: Lk, track: Publication['track']): Publication =>
  new lk.LocalTrackPublication(lk.Track.Kind.Video, cameraInfo(), track);

// Test-only: our client over a real LiveKit room whose own camera is published and on; only the
// connection and the phone's camera are fakes.
export async function joinedWithCamera() {
  const { lk, camera } = phoneWithCamera();
  const room = new lk.Room();
  jest.spyOn(room, 'connect').mockResolvedValue();
  const client = createNativeClient({
    lk: { ...lk, Room: jest.fn(() => room) },
  } as unknown as LiveKitNative);
  await client.connect(JOIN, { mic: false, cam: false });
  const track = await lk.createLocalVideoTrack({ facingMode: 'user' });
  track.source = lk.Track.Source.Camera;
  /** The camera in the room, as LiveKit leaves it once the server has taken it. */
  const send = () => {
    room.localParticipant.trackPublications.set('TR_cam', published(lk, track));
  };
  send();
  return { lk, room, client, camera, track, send };
}
