import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { StageToggleShowcase } from '@ab/web-kit/classroom/room/books/room/BooksButton/StageToggle/StageToggle.showcase';

const T = t.bookRoom.toggle;
const FRAMES = ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark'];

it('draws its four states in every direction, theme and phone width', () => {
  render(<StageToggleShowcase />);
  for (const key of FRAMES.flatMap((f) => [`${f}-360`, `${f}-390`])) {
    const frame = screen.getByRole('region', { name: key });
    const names = within(frame)
      .getAllByRole('button')
      .map((b) => b.textContent);
    expect(names).toEqual([T.hideBook, T.showBook, T.hideQuran, T.showQuran]);
    expect([frame.dir, frame.dataset.theme]).toEqual(key.split('-').slice(0, 2));
  }
});
