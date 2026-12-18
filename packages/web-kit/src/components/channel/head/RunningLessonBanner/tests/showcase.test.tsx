import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RunningLessonBannerShowcase } from '@ab/web-kit/components/channel/head/RunningLessonBanner/RunningLessonBanner.showcase';

it('draws every state in every direction and theme', () => {
  render(<RunningLessonBannerShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    expect(within(frame).getAllByRole('button', { name: t.lessonLive.join })).toHaveLength(4);
    expect(within(frame).getAllByRole('button', { name: t.lessonLive.back })).toHaveLength(1);
    expect(within(frame).getAllByRole('region')).toHaveLength(6);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
