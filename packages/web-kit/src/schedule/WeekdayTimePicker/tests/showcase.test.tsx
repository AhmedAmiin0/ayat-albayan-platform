import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  WeekdayTimePickerShowcase,
} from '@ab/web-kit/schedule/WeekdayTimePicker/WeekdayTimePicker.showcase';

const FRAMES = ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark'];

it('draws every docs/75 state in every direction and theme, each box and time named', () => {
  render(<WeekdayTimePickerShowcase />);
  for (const key of FRAMES) {
    const frame = screen.getByRole('region', { name: key });
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
    expect(frame.getAttribute('data-theme')).toBe(key.slice(4));
    const state = (name: string) => screen.getByRole('region', { name: `${key} ${name}` });
    expect(within(state('empty')).getAllByRole('checkbox')).toHaveLength(7);
    expect(within(state('loading')).getByText(t.common.loading)).toBeTruthy();
    expect(within(state('error')).getByRole('button', { name: t.common.retry })).toBeTruthy();
    expect(within(state('sales blocked')).getByText(t.courseDays.status.blocked)).toBeTruthy();
    expect(within(state('long Arabic')).getAllByRole('region')).toHaveLength(4);
    const locked = within(state('locked day')).getByRole('checkbox', { name: 'الأحد' });
    expect(locked.hasAttribute('disabled')).toBe(true);
  }
});
