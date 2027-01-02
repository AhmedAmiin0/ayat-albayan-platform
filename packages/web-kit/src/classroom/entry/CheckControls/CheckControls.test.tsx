import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';
import type { DeviceControl } from '@ab/web-kit/classroom/entry/use-device-check';
import { CheckControls } from './CheckControls';

const C = t.roomFlow.check;

const device = (deviceId: string, label: string): MediaDeviceInfo => ({
  deviceId,
  label,
  groupId: '',
  kind: 'audioinput',
  toJSON: () => ({}),
});

const track = (deviceId: string): MediaStreamTrack =>
  ({ getSettings: () => ({ deviceId }) }) as MediaStreamTrack;

function control(kind: MediaDevice, devices: MediaDeviceInfo[], id?: string): DeviceControl {
  return {
    device: kind,
    on: true,
    id,
    trouble: null,
    toggle: vi.fn(),
    choose: vi.fn(),
    state: { status: 'on', track: track('b'), devices },
  };
}

const check = (mic: DeviceControl, cam: DeviceControl) => ({
  mic,
  cam,
  troubles: [],
  asking: false,
  retry: vi.fn(),
  choice: vi.fn(),
});

describe('CheckControls', () => {
  it('switches the microphone and camera off with the room buttons', () => {
    const mic = control('mic', []);
    const cam = control('cam', []);
    render(<CheckControls check={check(mic, cam)} />);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.micOff }));
    fireEvent.click(screen.getByRole('button', { name: t.classroom.camOff }));
    expect(mic.toggle).toHaveBeenCalledOnce();
    expect(cam.toggle).toHaveBeenCalledOnce();
  });

  it('lists devices only when there is a choice, on the one the browser opened', () => {
    const mic = control('mic', [device('a', 'Mic A'), device('b', 'Mic B')]);
    render(<CheckControls check={check(mic, control('cam', [device('c', 'Cam')]))} />);
    const list = screen.getByRole<HTMLSelectElement>('combobox', { name: C.micPick });
    expect(list.value).toBe('b');
    expect(screen.queryByRole('combobox', { name: C.camPick })).toBeNull();
    fireEvent.change(list, { target: { value: 'a' } });
    expect(mic.choose).toHaveBeenCalledWith('a');
  });

  it('keeps the picked device and names an unlabelled one by its kind', () => {
    const mic = control('mic', [device('a', ''), device('b', 'Mic B')], 'a');
    render(<CheckControls check={check(mic, control('cam', []))} />);
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: C.micPick }).value).toBe('a');
    expect(screen.getByRole('option', { name: C.micPick })).toBeTruthy();
  });
});
