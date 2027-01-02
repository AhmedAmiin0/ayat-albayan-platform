import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { troubleLines, troubleSteps } from '@ab/web-kit/classroom/room/device-trouble';

const E = t.classroom.error;
const H = t.classroom.deviceHelp;

describe('troubleLines', () => {
  it('words each device by what happened to it', () => {
    expect(troubleLines([{ device: 'cam', kind: 'busy' }])).toEqual([E.cam_busy]);
    expect(troubleLines([{ device: 'mic', kind: 'busy' }])).toEqual([E.mic_busy]);
    expect(troubleLines([{ device: 'cam', kind: 'lost' }])).toEqual([E.cam_lost]);
    expect(troubleLines([{ device: 'mic', kind: 'lost' }])).toEqual([E.mic_lost]);
  });

  it('says «no device» once for both', () => {
    const both = [
      { device: 'mic', kind: 'missing' },
      { device: 'cam', kind: 'missing' },
    ] as const;
    expect(troubleLines(both)).toEqual([E.device_missing]);
  });
});

const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1';
const DENIED = [{ device: 'cam', kind: 'denied' }] as const;

describe('troubleSteps: how to allow a refused device, by browser', () => {
  it.each([
    ['Chrome', ANDROID, H.chrome],
    ['Safari', IPHONE, H.safari],
    ['WhatsApp’s own browser', `${ANDROID} WhatsApp/2.26`, H.inApp],
    ['another browser', 'Something/1.0', H.chrome],
  ])('in %s', (_browser, ua, steps) => {
    expect(troubleSteps(DENIED, ua)).toBe(steps);
  });

  it('has none for a device that was not refused', () => {
    expect(troubleSteps([{ device: 'cam', kind: 'busy' }], ANDROID)).toBeNull();
    expect(troubleSteps([], ANDROID)).toBeNull();
  });
});
