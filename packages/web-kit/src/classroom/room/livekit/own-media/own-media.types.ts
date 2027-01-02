import type { MuteSource } from '@ab/schedule';
import type {
  CamTurn,
  MediaChoice,
  MediaDevice,
  MediaFailure,
  ModeratedEvent,
  RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';

type Listen<T> = (listener: (value: T) => void) => () => void;

/** `user`: the camera on the screen's side, `environment`: the one on the back. */
export type CameraSide = 'user' | 'environment';

/** One own device by livekit's name and by the room's. */
export interface OwnSource {
  source: MuteSource;
  device: MediaDevice;
}

export interface OwnMutes {
  /** Runs what the person or this page asked of a device: its TrackMuted is nobody else's. */
  self: (device: MediaDevice, job: () => Promise<void>) => Promise<void>;
  /** A staff member closed the device. */
  onStaff: Listen<ModeratedEvent>;
  /** The device stopped on this side and livekit-client could not open it again. */
  onLost: Listen<MediaDevice>;
}

export interface OwnDevices {
  /** The browser was asked for a device and has not answered: its question may be up. */
  opening: () => boolean;
  /** The person's press. */
  set: (device: MediaDevice, on: boolean) => Promise<void>;
  /** Opens or closes a device for this page itself: no press, so nothing is remembered. */
  open: (device: MediaDevice) => Promise<void>;
  close: (device: MediaDevice) => Promise<void>;
  /** Opens what the page chose; those that did not open come back. */
  start: (media: MediaChoice) => Promise<MediaFailure[]>;
}

export interface CameraTurn {
  /** `none`: this is no phone with two cameras; `busy`: it is turning now. */
  state: () => CamTurn;
  /** Counts the cameras: the browser lists them once one was allowed. */
  count: () => Promise<void>;
  turn: () => Promise<void>;
  /** Runs `job` once no turn is under way: at once, unless it is turning now. */
  after: (job: () => Promise<void>) => Promise<void>;
}

/** One own device as the keeper sees it. */
export interface KeptDevice {
  device: MediaDevice;
  isOn: () => boolean;
  /** On, but the browser gets nothing from it any more. */
  isDead: () => boolean;
  open: () => Promise<void>;
  close: () => Promise<void>;
}

export interface Reopener {
  /** It is shut and nobody closed it: the next `resume` opens it. */
  want: () => void;
  /** Closes it for now, if it is on, to be opened again. */
  park: () => void;
  /** Ends the tries under way; the device stays wanted. */
  pause: () => void;
  /** Tries to open a wanted device, from the first try. */
  resume: () => void;
  /** The person decided, or the room is over. */
  forget: () => void;
}

export interface DeviceKeeper {
  /** livekit-client muted the device because it stopped. */
  lost: (device: MediaDevice) => void;
  pressed: (device: MediaDevice) => void;
  stop: () => void;
}

export interface OwnMedia {
  state: () => Pick<RoomSnapshot, 'opening' | 'camTurn'>;
  start: OwnDevices['start'];
  press: OwnDevices['set'];
  turnCamera: () => Promise<void>;
  onStaff: OwnMutes['onStaff'];
  /** The device stopped by itself and stayed shut after the last try. */
  onLost: Listen<MediaFailure>;
  /** The room is over: nothing opens a device any more. */
  stop: () => void;
}
