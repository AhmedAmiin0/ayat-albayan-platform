import { describe, expect, it, vi } from 'vitest';
import type { ProbeState } from '@ab/web-kit/classroom/entry/media-probe';
import type { DeviceControl } from '@ab/web-kit/classroom/entry/use-device-check';
import { currentId, devicesOf } from './picker.helpers';

const track = (deviceId: string | undefined): MediaStreamTrack =>
  ({ getSettings: () => ({ deviceId }) }) as MediaStreamTrack;

const control = (state: ProbeState, id?: string): DeviceControl => ({
  device: 'cam',
  on: true,
  id,
  state,
  problem: null,
  toggle: vi.fn(),
  choose: vi.fn(),
});

const on = (deviceId?: string): ProbeState => ({
  status: 'on',
  track: track(deviceId),
  devices: [],
});

describe('picker helpers', () => {
  it('currentId prefers the picked device, then the opened one, else none', () => {
    expect(currentId(control(on('opened'), 'picked'))).toBe('picked');
    expect(currentId(control(on('opened')))).toBe('opened');
    expect(currentId(control(on()))).toBe('');
    expect(currentId(control({ status: 'starting' }))).toBe('');
  });

  it('devicesOf lists devices only while the device is on', () => {
    expect(devicesOf(control(on()))).toEqual([]);
    expect(devicesOf(control({ status: 'denied' }))).toEqual([]);
  });
});
