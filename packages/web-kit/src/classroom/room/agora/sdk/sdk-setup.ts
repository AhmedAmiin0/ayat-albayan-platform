import {
  disableLogUpload,
  onAutoplayFailed,
  setLogLevel,
  setParameter,
} from 'agora-rtc-sdk-ng/esm';
import { channel } from '@ab/web-kit/classroom/room/engine';

const ERRORS_ONLY = 3;

/** The SDK's own 2 s would light a speaker's ring after they are done. */
const VOLUME_EVERY_MS = 500;

const refusals = channel<null>();

/** The browser refused to play someone's sound: the SDK has one slot for the whole page. */
export const onSoundRefused = refusals.on;

/** The SDK's page-wide settings; saying them again for the next room changes nothing. */
export function setUpSdk(): void {
  setLogLevel(ERRORS_ONLY);
  disableLogUpload();
  setParameter('AUDIO_VOLUME_INDICATION_INTERVAL', VOLUME_EVERY_MS);
  onAutoplayFailed(() => refusals.emit(null));
}
