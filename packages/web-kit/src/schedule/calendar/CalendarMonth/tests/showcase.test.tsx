import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CalendarMonthShowcase } from '@ab/web-kit/schedule/calendar/CalendarMonth/CalendarMonth.showcase';

const FRAMES = ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark'];

it('draws every state in every direction and theme, each day and line a named button', () => {
  render(<CalendarMonthShowcase />);
  for (const key of FRAMES) {
    const frame = screen.getByRole('region', { name: key });
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
    expect(frame.getAttribute('data-theme')).toBe(key.slice(4));
    const state = (name: string) => screen.getByRole('region', { name: `${key} ${name}` });
    const today = within(state('empty'))
      .getAllByRole('button', { name: /^افتح يوم/ })
      .filter((d) => d.getAttribute('aria-current') === 'date');
    expect(today).toHaveLength(1);
    expect(today[0]?.className).toContain('min-h-11');
    const more = within(state('more than fit'));
    expect(more.getByRole('button', { name: '3 حلقات أخرى' })).toBeTruthy();
    expect(within(state('long Arabic')).getByRole('button', { name: /عبد الرحمن/ })).toBeTruthy();
  }
});
