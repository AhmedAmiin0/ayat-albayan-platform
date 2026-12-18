import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LessonDates } from './LessonDates';

const LINES = [
  {
    key: '0',
    label: 'الأحد 4:00 م',
    dates: [
      { date: '2026-10-04', text: '4 أكتوبر', clash: false },
      { date: '2026-10-11', text: '11 أكتوبر', clash: true },
    ],
  },
];

describe('LessonDates: the course dates as the picks change', () => {
  it('the count line, each day with its dates, a clash marked and named in words', () => {
    const clash = 'يتعارض مع حلقة أخرى في 11 أكتوبر';
    const { container } = render(<LessonDates title="حلقتان" lines={LINES} clash={clash} />);
    expect(screen.getByText('حلقتان')).toBeTruthy();
    expect(screen.getByText(clash)).toBeTruthy();
    const mark = container.querySelector('[aria-hidden="true"]');
    expect(mark?.parentElement?.textContent).toContain('11 أكتوبر');
    expect(mark?.parentElement?.className).toMatch(/text-act/);
    expect(container.firstElementChild?.getAttribute('aria-live')).toBe('polite');
    expect(container.firstElementChild?.className).toMatch(/bg-sunk/);
  });

  it('nothing to list yet: the live region stays mounted and empty', () => {
    const { container } = render(<LessonDates title="" lines={[]} clash={null} />);
    expect(container.firstElementChild?.getAttribute('aria-live')).toBe('polite');
    expect(container.textContent).toBe('');
    expect(container.firstElementChild?.className).not.toMatch(/bg-sunk/);
  });
});
