import { describe, expect, it, vi } from 'vitest';
import type { DeviceControl } from '@ab/web-kit/classroom/entry/use-device-check';
import { problemLines } from './problems.helpers';

const control = (problem: string | null): DeviceControl => ({
  device: 'mic',
  on: true,
  id: undefined,
  state: { status: 'off' },
  problem,
  toggle: vi.fn(),
  choose: vi.fn(),
});

const check = (mic: string | null, cam: string | null) => ({
  mic: control(mic),
  cam: control(cam),
  retry: vi.fn(),
  choice: vi.fn(),
});

describe('problemLines', () => {
  it('is empty while both devices are fine', () => {
    expect(problemLines(check(null, null))).toEqual([]);
  });

  it('keeps one line per distinct problem', () => {
    expect(problemLines(check('mic refused', 'cam refused'))).toEqual([
      'mic refused',
      'cam refused',
    ]);
    expect(problemLines(check('none', 'none'))).toEqual(['none']);
    expect(problemLines(check(null, 'cam refused'))).toEqual(['cam refused']);
  });
});
