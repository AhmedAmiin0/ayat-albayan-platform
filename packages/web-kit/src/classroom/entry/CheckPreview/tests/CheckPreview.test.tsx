import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ProbeState } from '@ab/web-kit/classroom/entry/media-probe';
import { CheckPreview } from '@ab/web-kit/classroom/entry/CheckPreview';

const C = t.roomFlow.check;

const camera = (facingMode?: string) =>
  ({ getSettings: () => ({ facingMode }) }) as MediaStreamTrack;

describe('CheckPreview', () => {
  it.each([
    ['the front camera', 'user', true],
    ['a computer’s camera', undefined, true],
    ['the back camera', 'environment', false],
  ])('%s: as in a mirror only when it faces the person', (_which, side, mirrored) => {
    const cam = { status: 'on', track: camera(side), devices: [] } satisfies ProbeState;
    const { container } = render(<CheckPreview cam={cam} />);
    const drawn = container.querySelector('video')?.className.includes('-scale-x-100');
    expect(drawn).toBe(mirrored);
  });

  it.each([
    ['starting', C.starting],
    ['denied', C.camDenied],
    ['busy', C.camBusy],
    ['off', t.mobileRoom.preview.camOff],
    ['missing', t.mobileRoom.preview.camOff],
  ] as const)('a %s camera shows why there is no picture', (status, words) => {
    render(<CheckPreview cam={{ status }} />);
    expect(screen.getByRole('status').textContent).toContain(words);
  });

  it('a live camera shows the picture instead of a reason', () => {
    const track = camera();
    const { container } = render(<CheckPreview cam={{ status: 'on', track, devices: [] }} />);
    expect(container.querySelector('video')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText(t.classroom.you)).toBeTruthy();
  });
});
