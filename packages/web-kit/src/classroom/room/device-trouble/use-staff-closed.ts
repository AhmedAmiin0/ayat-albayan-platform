import { muteSchema } from '@ab/schedule';
import { useState } from 'react';
import { z } from 'zod';
import type {
  MediaDevice,
  ModeratedEvent,
  RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import { mediaDeviceSchema } from './device-trouble.schemas';
import { devicesOn } from './devices-on';

const DEVICE = z
  .record(muteSchema.shape.source, mediaDeviceSchema)
  .readonly()
  .decode({ microphone: 'mic', camera: 'cam' });

type Devices = readonly MediaDevice[];

/** The own devices a staff member closed, each until it is on again, pressed or put away. */
export function useStaffClosed() {
  const [closed, setClosed] = useState<Devices>([]);
  const drop = (gone: ReadonlySet<MediaDevice>) =>
    setClosed((all) =>
      all.some((device) => gone.has(device)) ? all.filter((device) => !gone.has(device)) : all,
    );
  return {
    devices: mediaDeviceSchema.options.filter((device) => closed.includes(device)),
    add: ({ source }: ModeratedEvent) => setClosed((all) => [...all, DEVICE[source]]),
    seen: (snap: RoomSnapshot) => drop(devicesOn(snap)),
    forget: (device: MediaDevice) => drop(new Set([device])),
  };
}
