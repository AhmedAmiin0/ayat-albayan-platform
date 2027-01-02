import { uaFamilySchema } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { uaFamily } from '@ab/web-kit/classroom/room/livekit/room-events';
import { z } from 'zod';
import {
  mediaDeviceSchema,
  mediaFaultSchema,
  troubleKindSchema,
  type DeviceTrouble,
} from './device-trouble.schemas';
import type { TroubleLine } from './device-trouble.types';

const E = t.classroom.error;
const H = t.classroom.deviceHelp;

const WORDS = z
  .record(mediaDeviceSchema, z.record(troubleKindSchema, z.string()))
  .readonly()
  .decode({
    mic: { denied: E.mic_denied, busy: E.mic_busy, missing: E.device_missing, lost: E.mic_lost },
    cam: { denied: E.cam_denied, busy: E.cam_busy, missing: E.device_missing, lost: E.cam_lost },
  });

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

const isDenied = ({ kind }: DeviceTrouble): boolean => kind === mediaFaultSchema.enum.denied;

/** A device was refused, so only the browser's own steps open it. */
export const isRefused = (troubles: readonly DeviceTrouble[]): boolean => troubles.some(isDenied);

const wordsOf = ({ device, kind }: DeviceTrouble): string => WORDS[device][kind];

/** Refused is one line, for one device or for both, with how to allow it in this browser. */
function refusedLines(refused: readonly DeviceTrouble[], ua: string): TroubleLine[] {
  const [first, second] = refused;
  if (!first) return [];
  return [{ text: second ? E.mic_cam_denied : wordsOf(first), steps: STEPS[uaFamily(ua)] }];
}

/** One line per distinct trouble: no device at all reads as one. */
export const troubleLines = (troubles: readonly DeviceTrouble[], ua: string): TroubleLine[] => {
  const others = troubles.filter((trouble) => !isDenied(trouble)).map(wordsOf);
  return [
    ...refusedLines(troubles.filter(isDenied), ua),
    ...[...new Set(others)].map((text) => ({ text, steps: null })),
  ];
};
