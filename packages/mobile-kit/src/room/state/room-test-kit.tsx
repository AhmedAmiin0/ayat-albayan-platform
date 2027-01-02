// Test-only fakes for the room screen (docs/35): a fake platform (no native module in Node) over
// the fake client of fake-room-client.ts. No network, no media.
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { CamMicAnswer, RoomPlatform, RoomTile } from '../model/room-types';
import { fakeClient, type FakeClient } from './fake-room-client';

const GRANTED: CamMicAnswer = { mic: 'granted', cam: 'granted' };

export interface FakePlatform extends RoomPlatform {
  client: FakeClient;
  stopPreview: jest.Mock;
  audio: { start: jest.Mock; stop: jest.Mock; current: jest.Mock; next: jest.Mock };
  media: Record<'check' | 'ask' | 'askMic' | 'askCam', jest.Mock> & { tellsRefusal: boolean };
  reportMicOff: jest.Mock;
  reportCamOff: jest.Mock;
  devices: { load: jest.Mock; save: jest.Mock };
  screen: { keepOn: jest.Mock; allowOff: jest.Mock };
}

export function fakePlatform(
  check: CamMicAnswer = GRANTED,
  ask: CamMicAnswer = GRANTED,
): FakePlatform {
  const client = fakeClient();
  const stopPreview = jest.fn();
  return {
    client,
    stopPreview,
    createClient: () => client,
    Video: ({ mirror, fit }) => <View testID={mirror ? 'video-mirrored' : `video-${fit}`} />,
    PreviewVideo: ({ streamUrl }) => <View testID={`preview-${streamUrl}`} />,
    openPreview: jest.fn(() => Promise.resolve({ streamUrl: 'cam-1', stop: stopPreview })),
    media: {
      tellsRefusal: true,
      check: jest.fn(() => Promise.resolve(check)),
      ask: jest.fn(() => Promise.resolve(ask)),
      askMic: jest.fn(() => Promise.resolve(ask.mic)),
      askCam: jest.fn(() => Promise.resolve(ask.cam)),
    },
    reportMicOff: jest.fn(),
    reportCamOff: jest.fn(),
    audio: {
      start: jest.fn(() => Promise.resolve()),
      stop: jest.fn(() => Promise.resolve()),
      current: jest.fn(() => Promise.resolve('headset')),
      next: jest.fn(() => Promise.resolve('speaker')),
    },
    // No choice kept yet: the preview shows (the first time).
    devices: { load: jest.fn(() => Promise.resolve(null)), save: jest.fn(() => Promise.resolve()) },
    screen: { keepOn: jest.fn(), allowOff: jest.fn() },
  };
}

export function tile(over: Partial<RoomTile> = {}): RoomTile {
  return {
    key: 'p1:camera',
    identity: 'guest-0123456789ab',
    role: 'guest',
    name: 'Suhaila',
    local: false,
    screen: false,
    micOn: true,
    camOn: false,
    speaking: false,
    video: null,
    ratio: null,
    ...over,
  };
}

export const LESSON = { kind: 'lesson', id: '0a5c2b1e-6c3e-4d61-9a43-1b2f9b8e7d10' } as const;
export const CREDS = {
  url: 'wss://lk.example.org',
  token: 'tok-1',
  role: 'teacher',
  chat: true,
  meet: false,
} as const;

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

/** The screen inside a safe area, as the app's root gives it. */
export const withInsets = (el: ReactElement) => (
  <SafeAreaProvider initialMetrics={METRICS}>{el}</SafeAreaProvider>
);
