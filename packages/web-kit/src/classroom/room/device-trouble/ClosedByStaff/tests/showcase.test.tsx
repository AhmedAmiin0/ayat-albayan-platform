import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { ClosedByStaffShowcase } from '@ab/web-kit/classroom/room/device-trouble/ClosedByStaff/ClosedByStaff.showcase';

it('draws both devices in every direction and theme, each with its way back', () => {
  render(<ClosedByStaffShowcase />);
  SHOWCASE_FRAMES.forEach((f) => {
    const frame = within(screen.getByRole('region', { name: f.key }));
    expect(frame.getByText(t.classroom.mute.byStaff)).toBeTruthy();
    expect(frame.getByText(t.classroom.mute.camByStaff)).toBeTruthy();
    expect(frame.getByRole('button', { name: t.classroom.camOn })).toBeTruthy();
  });
});
