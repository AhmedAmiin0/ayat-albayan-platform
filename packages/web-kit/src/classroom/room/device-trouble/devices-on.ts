import type { MediaDevice, RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import { mediaDeviceSchema } from './device-trouble.schemas';

const IS_ON = {
  mic: (snap) => snap.micOn,
  cam: (snap) => snap.camOn,
} satisfies Record<MediaDevice, (snap: RoomSnapshot) => boolean>;

export const devicesOn = (snap: RoomSnapshot): ReadonlySet<MediaDevice> =>
  new Set(mediaDeviceSchema.options.filter((device) => IS_ON[device](snap)));
