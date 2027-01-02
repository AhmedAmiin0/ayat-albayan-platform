import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { isRefused, troubleLines } from '@ab/web-kit/classroom/room/device-trouble';

const E = t.classroom.error;
const H = t.classroom.deviceHelp;
const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1';

const mic = { device: 'mic', kind: 'denied' } as const;
const cam = { device: 'cam', kind: 'denied' } as const;
const plain = (text: string) => ({ text, steps: null });

describe('troubleLines: what happened, one line each', () => {
  it('words each device by what happened to it', () => {
    const of = (trouble: Parameters<typeof troubleLines>[0][number]) =>
      troubleLines([trouble], ANDROID);
    expect(of({ device: 'cam', kind: 'busy' })).toEqual([plain(E.cam_busy)]);
    expect(of({ device: 'mic', kind: 'busy' })).toEqual([plain(E.mic_busy)]);
    expect(of({ device: 'cam', kind: 'lost' })).toEqual([plain(E.cam_lost)]);
    expect(of({ device: 'mic', kind: 'lost' })).toEqual([plain(E.mic_lost)]);
  });

  it('says «no device» once for both', () => {
    const both = [
      { device: 'mic', kind: 'missing' },
      { device: 'cam', kind: 'missing' },
    ] as const;
    expect(troubleLines(both, ANDROID)).toEqual([plain(E.device_missing)]);
  });

  it.each([
    ['the microphone', [mic], E.mic_denied],
    ['the camera', [cam], E.cam_denied],
    ['both', [mic, cam], E.mic_cam_denied],
  ])('refused, %s: one line that carries the steps', (_what, troubles, text) => {
    expect(troubleLines(troubles, ANDROID)).toEqual([{ text, steps: H.chrome }]);
  });

  it('a refused microphone beside a held camera: the steps stay with the refused one', () => {
    const held = { device: 'cam', kind: 'busy' } as const;
    expect(troubleLines([mic, held], ANDROID)).toEqual([
      { text: E.mic_denied, steps: H.chrome },
      plain(E.cam_busy),
    ]);
  });
});

describe('troubleLines: how to allow a refused device, by browser', () => {
  it.each([
    ['Chrome', ANDROID, H.chrome],
    ['Safari', IPHONE, H.safari],
    ['WhatsApp’s own browser', `${ANDROID} WhatsApp/2.26`, H.inApp],
    ['another browser', 'Something/1.0', H.chrome],
  ])('in %s', (_browser, ua, steps) => {
    expect(troubleLines([cam], ua)[0]?.steps).toBe(steps);
  });

  it('only a refused one needs them', () => {
    expect(isRefused([cam])).toBe(true);
    expect(isRefused([{ device: 'cam', kind: 'busy' }])).toBe(false);
    expect(isRefused([])).toBe(false);
  });
});
