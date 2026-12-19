import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { AudioStripShowcase } from '@ab/web-kit/classroom/flow/AudioStrip/AudioStrip.showcase';

it('draws the held-back and the refused strip once in every direction and theme', () => {
  render(<AudioStripShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const lines = within(frame).getAllByRole('status').map((s) => s.textContent);
    expect(lines).toEqual([t.classroom.audioBlocked, t.classroom.error.audio_failed, '']);
    expect(within(frame).getAllByRole('button', { name: t.classroom.enableAudio })).toHaveLength(2);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
