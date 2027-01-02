import { z } from 'zod';
import { mediaDeviceSchema } from '@ab/web-kit/classroom/room/device-trouble/device-trouble.schemas';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ClosedByStaffProps } from './ClosedByStaff.types';

const M = t.classroom.mute;

const WORDS = z
  .record(mediaDeviceSchema, z.object({ line: z.string(), open: z.string() }))
  .readonly()
  .decode({
    mic: { line: M.byStaff, open: t.classroom.micOn },
    cam: { line: M.camByStaff, open: t.classroom.camOn },
  });

/** One notice for each closed device: who closed it, and the press that opens it again. */
export function noticesOf({ staffClosed, forgetStaffClosed, ...room }: ClosedByStaffProps['room']) {
  const press = { mic: room.toggleMic, cam: room.toggleCamera };
  return staffClosed.map((device) => ({
    device,
    ...WORDS[device],
    onOpen: press[device],
    onClose: () => forgetStaffClosed(device),
  }));
}
