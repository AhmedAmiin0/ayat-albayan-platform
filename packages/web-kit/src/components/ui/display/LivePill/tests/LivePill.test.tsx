import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LivePill } from '@ab/web-kit/components/ui/display/LivePill';
import { LivePillShowcase } from '@ab/web-kit/components/ui/display/LivePill/LivePill.showcase';

it('says «live lesson» in words, its dot only confirms it', () => {
  render(<LivePill />);
  const pill = screen.getByText(t.lessonLive.pill);
  expect(pill.closest('[data-live-pill]')?.querySelector('[aria-hidden="true"]')).toBeTruthy();
});

it('takes another word where a screen needs one', () => {
  render(<LivePill label="مباشر" />);
  expect(screen.getByText('مباشر')).toBeTruthy();
});

it('the showcase draws it in every direction and theme', () => {
  render(<LivePillShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    expect(within(frame).getAllByText(t.lessonLive.pill)).toHaveLength(1);
  }
});
