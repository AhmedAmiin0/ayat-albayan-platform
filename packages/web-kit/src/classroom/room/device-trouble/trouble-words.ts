import { uaFamilySchema } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { uaFamily } from '@ab/web-kit/classroom/room/livekit/room-events';
import { z } from 'zod';
import { mediaDeviceSchema, troubleKindSchema, type DeviceTrouble } from './device-trouble.schemas';

const E = t.classroom.error;
const H = t.classroom.deviceHelp;

const WORDS = z
  .record(mediaDeviceSchema, z.record(troubleKindSchema, z.string()))
  .readonly()
  .decode({
    mic: { denied: E.mic_denied, busy: E.mic_busy, missing: E.device_missing, lost: E.mic_lost },
    cam: { denied: E.cam_denied, busy: E.cam_busy, missing: E.device_missing, lost: E.cam_lost },
  });

/** One line per distinct trouble: both refused read as two, no device at all as one. */
export const troubleLines = (troubles: readonly DeviceTrouble[]): string[] => [
  ...new Set(troubles.map(({ device, kind }) => WORDS[device][kind])),
];

/** Where each browser keeps a page's permissions; the others name theirs as Chrome does. */
const STEPS = z.record(uaFamilySchema, z.string()).readonly().decode({
  whatsapp: H.inApp,
  facebook: H.inApp,
  instagram: H.inApp,
  webview: H.inApp,
  safari: H.safari,
  chrome: H.chrome,
  edge: H.chrome,
  firefox: H.chrome,
  other: H.chrome,
});

const isDenied = ({ kind }: DeviceTrouble): boolean => kind === 'denied';

/** How to allow a refused device in this browser; null when none was refused. */
export const troubleSteps = (troubles: readonly DeviceTrouble[], ua: string): string | null =>
  troubles.some(isDenied) ? STEPS[uaFamily(ua)] : null;
