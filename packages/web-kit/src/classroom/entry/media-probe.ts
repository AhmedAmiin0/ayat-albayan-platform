import { z } from 'zod';
import type { MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';
import {
  mediaFaultSchema,
  type DeviceTrouble,
  type MediaFault,
} from '@ab/web-kit/classroom/room/device-trouble';

/** One device in the check: starting, live (with its track), switched off, or a problem. */
export type ProbeState =
  | { status: 'starting' }
  | { status: 'on'; track: MediaStreamTrack; devices: MediaDeviceInfo[] }
  | { status: 'off' }
  | { status: MediaFault };

/** What keeps a device of the check from opening; null while it is fine. */
export function troubleOf(device: MediaDevice, { status }: ProbeState): DeviceTrouble | null {
  const kind = mediaFaultSchema.safeParse(status);
  return kind.success ? { device, kind: kind.data } : null;
}

const KIND: Readonly<Record<MediaDevice, 'audio' | 'video'>> = { mic: 'audio', cam: 'video' };
const INPUT: Readonly<Record<MediaDevice, MediaDeviceKind>> = {
  mic: 'audioinput',
  cam: 'videoinput',
};

/** getUserMedia's constraints for one device, on the picked one when there is a pick. */
export function constraintsOf(
  device: MediaDevice,
  deviceId: string | undefined,
): MediaStreamConstraints {
  return { [KIND[device]]: deviceId ? { deviceId: { exact: deviceId } } : true };
}

/** The devices of that kind (their names show once the person allowed it). */
export const inputsOf = (device: MediaDevice, all: readonly MediaDeviceInfo[]) =>
  all.filter((d) => d.kind === INPUT[device]);

// Only a secure page has navigator.mediaDevices, whatever the DOM types say.
const probeSchema = z.object({
  mediaDevices: z.object({ getUserMedia: z.custom<unknown>((v) => typeof v === 'function') }),
});

/** The browser can ask for a camera or microphone at all. */
export const canProbe = (): boolean => probeSchema.safeParse(navigator).success;
