import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RingButtonShowcase } from '@ab/web-kit/components/lesson-call/RingButton/RingButton.showcase';

it('draws every face in every direction and theme', () => {
  render(<RingButtonShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    expect(within(frame).getAllByRole('button')).toHaveLength(7);
    expect(within(frame).getAllByRole('status')).toHaveLength(4);
    expect(within(frame).getByRole('alert').textContent).toBe(t.lessonCall.refusal.daily_limit);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
