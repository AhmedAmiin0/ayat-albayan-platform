import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LessonCallButtonShowcase } from '@ab/web-kit/components/channel/head/LessonCallButton/LessonCallButton.showcase';

it('draws every state in every direction and theme, open only inside the window', () => {
  render(<LessonCallButtonShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const buttons = within(frame).getAllByRole('button', {
      name: new RegExp(t.lessonLive.call.call),
    });
    expect(buttons.map((b) => b.hasAttribute('disabled'))).toEqual([false, true, true, true]);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
