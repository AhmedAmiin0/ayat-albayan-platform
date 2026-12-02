import type { DeviceControl } from '@ab/web-kit/classroom/entry/use-device-check';

/** The picked device, else the one the browser opened. */
export const currentId = (c: DeviceControl): string =>
  c.id ?? (c.state.status === 'on' ? (c.state.track.getSettings().deviceId ?? '') : '');

/** The devices to choose from, none until the device is on. */
export const devicesOf = (c: DeviceControl): MediaDeviceInfo[] =>
  c.state.status === 'on' ? c.state.devices : [];
