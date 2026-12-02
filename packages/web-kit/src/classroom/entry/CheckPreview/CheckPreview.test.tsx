import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { CheckPreview } from './CheckPreview';

const C = t.roomFlow.check;

describe('CheckPreview', () => {
  it.each([
    ['starting', C.starting],
    ['denied', C.camDenied],
    ['off', t.mobileRoom.preview.camOff],
    ['missing', t.mobileRoom.preview.camOff],
  ] as const)('a %s camera shows why there is no picture', (status, words) => {
    render(<CheckPreview cam={{ status }} />);
    expect(screen.getByRole('status').textContent).toContain(words);
  });

  it('a live camera shows the picture instead of a reason', () => {
    const track = {} as MediaStreamTrack;
    const { container } = render(<CheckPreview cam={{ status: 'on', track, devices: [] }} />);
    expect(container.querySelector('video')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText(t.classroom.you)).toBeTruthy();
  });
});
