import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { BookRefusedShowcase } from './BookRefused.showcase';

const FRAMES = ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark'];

it('says its line in every direction, theme and phone width, with nothing to press', () => {
  render(<BookRefusedShowcase />);
  for (const key of FRAMES.flatMap((f) => [`${f}-360`, `${f}-390`])) {
    const frame = screen.getByRole('region', { name: key });
    expect(within(frame).getByRole('status').textContent).toBe(t.bookRoom.toggle.refused);
    expect(within(frame).queryAllByRole('button')).toEqual([]);
    expect([frame.dir, frame.dataset.theme]).toEqual(key.split('-').slice(0, 2));
  }
});
