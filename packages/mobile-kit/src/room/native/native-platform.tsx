import type { ComponentProps } from 'react';
import { reportCrash } from '../../root/crash';
import type { RoomPlatform } from '../model/room-types';
import { deviceMemory } from './device-memory';
import { nativeKeepAwake } from './keep-awake.native.adapter';
import { liveKitNative, type LiveKitNative } from './livekit-native';
import { nativeAudio } from './native-audio';
import { createNativeClient } from './native-client';
import { nativeMedia, openPreview } from './native-media';

type TrackRef = ComponentProps<LiveKitNative['sdk']['VideoTrack']>['trackRef'];

const fill = { flex: 1 } as const;

function platformOf(n: LiveKitNative): RoomPlatform {
  const { VideoTrack } = n.sdk;
  const { RTCView } = n.rtc;
  return {
    createClient: () => createNativeClient(n),
    // The tile's video is the TrackReference built in native-store.ts; a screen is never cropped.
    Video: ({ video, mirror, fit }) => (
      <VideoTrack trackRef={video as TrackRef} mirror={mirror} objectFit={fit} style={fill} />
    ),
    PreviewVideo: ({ streamUrl }) => (
      <RTCView streamURL={streamUrl} mirror objectFit="cover" style={fill} />
    ),
    openPreview: () => openPreview(n),
    media: nativeMedia(),
    reportMicOff: (problem) => reportCrash(new Error(`room microphone off: ${problem}`)),
    reportCamOff: (problem) => reportCrash(new Error(`room camera off: ${problem}`)),
    audio: nativeAudio(n),
    devices: deviceMemory,
    screen: nativeKeepAwake(),
  };
}

/**
 * The real platform of the room screen, or null on a binary without LiveKit (the room then opens
 * the web).
 */
export async function nativeRoomPlatform(): Promise<RoomPlatform | null> {
  const n = await liveKitNative();
  return n ? platformOf(n) : null;
}
