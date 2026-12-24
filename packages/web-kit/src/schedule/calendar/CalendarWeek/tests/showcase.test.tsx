import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { CalendarWeekShowcase } from '@ab/web-kit/schedule/calendar/CalendarWeek/CalendarWeek.showcase';

const FRAMES = ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark'];

it('draws every state in every direction and theme, each block a named 44px button', () => {
  render(<CalendarWeekShowcase />);
  for (const key of FRAMES) {
    const frame = screen.getByRole('region', { name: key });
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
    expect(frame.getAttribute('data-theme')).toBe(key.slice(4));
    expect(frame.className).toContain('min-w-0');
    const state = (name: string) => screen.getByRole('region', { name: `${key} ${name}` });
    expect(state('one lesson').className).toContain('min-w-0');
    expect(within(state('empty')).queryAllByRole('button', { name: /Student/ })).toHaveLength(0);
    const group = within(state('side by side and a group')).getByRole('button', {
      name: /^4 حلقات/,
    });
    expect(group.textContent).toBe('+4');
    const beside = within(state('side by side and a group')).getByRole('button', {
      name: /Student A/,
    });
    expect(beside.children[1]?.textContent).toBe('Student A');
    const short = within(state('short lesson, 44px target')).getByRole('button', {
      name: /Student A/,
    });
    expect(short.className).toContain('min-h-11');
    const later = within(state('another week'));
    expect(later.queryByRole('img', { name: t.scheduleViews.now })).toBeNull();
  }
});
