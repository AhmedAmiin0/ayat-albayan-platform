import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { DeviceTroublesShowcase } from '@ab/web-kit/classroom/room/device-trouble/DeviceTroubles/DeviceTroubles.showcase';

it('draws the three states in every direction and theme, each with its way on', () => {
  render(<DeviceTroublesShowcase />);
  SHOWCASE_FRAMES.forEach((f) => {
    const frame = within(screen.getByRole('region', { name: f.key }));
    expect(frame.getAllByRole('button', { name: t.classroom.retry })).toHaveLength(3);
    expect(frame.getByText(t.classroom.error.cam_busy)).toBeTruthy();
    expect(frame.getByText(t.classroom.error.cam_lost)).toBeTruthy();
    expect(frame.getByText(t.classroom.deviceHelp.chrome)).toBeTruthy();
  });
});
