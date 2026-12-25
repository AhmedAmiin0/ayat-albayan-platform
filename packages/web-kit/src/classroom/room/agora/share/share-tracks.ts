import {
  createCustomVideoTrack,
  createScreenVideoTrack,
  type ILocalVideoTrack,
} from 'agora-rtc-sdk-ng/esm';

/** Sharp text rather than smooth motion: a page of the Quran, a lesson sheet. */
const SHARP = { optimizationMode: 'detail', bitrateMax: 2000 } as const;

/** With two cameras beside it this stays under 1080p, where Agora's price nearly doubles again. */
const SCREEN_SIZE = { width: { max: 1600 }, height: { max: 900 }, frameRate: 15 };

/** Asks the browser which screen; without its sound, as on LiveKit. */
export const captureScreen = (): Promise<ILocalVideoTrack> =>
  createScreenVideoTrack(
    {
      encoderConfig: { ...SCREEN_SIZE, bitrateMax: SHARP.bitrateMax },
      optimizationMode: SHARP.optimizationMode,
    },
    'disable',
  );

export const boardVideo = (canvas: MediaStreamTrack): ILocalVideoTrack =>
  createCustomVideoTrack({ mediaStreamTrack: canvas, ...SHARP });
