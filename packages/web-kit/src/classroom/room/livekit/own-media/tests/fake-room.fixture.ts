import type { Room } from 'livekit-client';
import { vi } from 'vitest';
import { emitter, fakeDevice, type Handler } from './fake-device.fixture';

// Test data only: one's own side of a livekit-client room.

/** What the modules under test import from livekit-client, in its own words. */
export const livekitEvents = {
  RoomEvent: { TrackMuted: 'trackMuted', LocalTrackPublished: 'localTrackPublished' },
  TrackEvent: { Ended: 'ended', Restarted: 'restarted' },
  Track: { Source: { Camera: 'camera', Microphone: 'microphone' } },
  VideoPresets: { h720: { resolution: { width: 1280, height: 720 } } },
};

type Wish = true | { deviceId: string };

export function fakeRoom() {
  const { on, emit } = emitter();
  const cam = fakeDevice('camera', emit);
  const mic = fakeDevice('microphone', emit);
  const BY_SOURCE: Record<string, typeof cam> = { camera: cam, microphone: mic };
  const room = {
    on: (event: string, handler: Handler) => {
      on(event, handler);
      return room;
    },
    localParticipant: {
      identity: 'me',
      isLocal: true,
      isSpeaking: false,
      isScreenShareEnabled: false,
      get trackPublications() {
        const all = [cam, mic].filter((device) => device.own.published);
        return new Map(all.map(({ publication }) => [publication.source, publication]));
      },
      get isCameraEnabled() {
        return !cam.own.isMuted;
      },
      get isMicrophoneEnabled() {
        return !mic.own.isMuted;
      },
      setCameraEnabled: vi.fn(cam.set),
      setMicrophoneEnabled: vi.fn(mic.set),
      createTracks: vi.fn(async ({ audio, video }: { audio?: Wish; video?: Wish }) => [
        ...(audio ? [await mic.create()] : []),
        ...(video ? [await cam.create()] : []),
      ]),
      publishTrack: vi.fn(async (track: unknown) => {
        [cam, mic].find((device) => device.track === track)?.publish();
      }),
      getTrackPublication: (source: string) =>
        BY_SOURCE[source]?.own.published ? BY_SOURCE[source].publication : undefined,
    },
  };
  /** The device goes live without a press; returns its track, to let it end. */
  const publish = (source: string) => {
    const device = BY_SOURCE[source] ?? cam;
    device.publish();
    return device.track;
  };
  return { room: room as unknown as Room, emit, publish, cam, mic };
}
