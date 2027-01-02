import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { TurnCameraShowcase } from '@ab/web-kit/classroom/room/components/TurnCamera/TurnCamera.showcase';

it('draws both sizes, ready and turning, in every direction and theme', () => {
  render(<TurnCameraShowcase />);
  SHOWCASE_FRAMES.forEach((f) => {
    const frame = within(screen.getByRole('region', { name: f.key }));
    const buttons = frame.getAllByRole('button', { name: t.mobileRoom.controls.switchCamera });
    expect(buttons.map((button) => button.getAttribute('aria-busy'))).toEqual([
      'false',
      'true',
      'false',
      'true',
    ]);
  });
});
