import { PermissionsAndroid, Platform, type Permission } from 'react-native';
import { camMicFromAndroid, fromAndroid } from '../model/cam-mic';
import type { PreviewAnswer } from '../model/room-ports.types';
import type { CamMicAnswer, RoomPlatform } from '../model/room-types';
import type { MediaAnswer } from '../model/mic';
import type { LiveKitNative } from './livekit-native';
import { turnOf } from './native-local';

const P = PermissionsAndroid.PERMISSIONS;
const GRANTED: CamMicAnswer = { mic: 'granted', cam: 'granted' };

/**
 * Already allowed? Android only: iOS answers inside getUserMedia (the plist texts, docs/35 §4), so
 * iOS goes straight to the preview and a refusal there leaves that device off.
 */
async function checkCamMic(): Promise<CamMicAnswer> {
  if (Platform.OS !== 'android') return GRANTED;
  const [mic, cam] = await Promise.all([
    PermissionsAndroid.check(P.RECORD_AUDIO),
    PermissionsAndroid.check(P.CAMERA),
  ]);
  return camMicFromAndroid(mic ? 'granted' : 'denied', cam ? 'granted' : 'denied');
}

/** After the MSA explanation: one Android dialog for both. */
async function askCamMic(): Promise<CamMicAnswer> {
  if (Platform.OS !== 'android') return GRANTED;
  const r = await PermissionsAndroid.requestMultiple([P.RECORD_AUDIO, P.CAMERA]);
  return camMicFromAndroid(r[P.RECORD_AUDIO], r[P.CAMERA]);
}

/** One device by itself (its button, the notice); no dialog when already allowed. */
async function askOne(device: Permission): Promise<MediaAnswer> {
  if (Platform.OS !== 'android') return 'granted';
  return fromAndroid(await PermissionsAndroid.request(device));
}

export const nativeMedia = (): RoomPlatform['media'] => ({
  tellsRefusal: Platform.OS === 'android',
  check: checkCamMic,
  ask: askCamMic,
  askMic: () => askOne(P.RECORD_AUDIO),
  askCam: () => askOne(P.CAMERA),
});

/** One's own front camera before joining; null when it cannot open (busy, none). */
export async function openPreview({ lk }: LiveKitNative): Promise<PreviewAnswer> {
  try {
    const track = await lk.createLocalVideoTrack({ facingMode: 'user' });
    const stream = track.mediaStream as unknown as { toURL?: () => string } | undefined;
    const streamUrl = stream?.toURL?.();
    if (!streamUrl) {
      track.stop();
      return null;
    }
    return { streamUrl, stop: () => track.stop() };
  } catch (e) {
    return turnOf(e) === 'refused' ? 'refused' : null;
  }
}
