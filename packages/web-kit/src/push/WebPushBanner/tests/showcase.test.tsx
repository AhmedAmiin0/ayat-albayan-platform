import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { WebPushBannerShowcase } from '@ab/web-kit/push/WebPushBanner/WebPushBanner.showcase';

it('draws the offer, the tap at work and a failed tap in every direction and theme', () => {
  render(<WebPushBannerShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const enable = within(frame).getAllByRole('button', { name: t.bell.push.banner.enable });
    expect(enable).toHaveLength(2);
    const working = within(frame).getByRole('button', { name: t.bell.push.working });
    expect(working.hasAttribute('disabled')).toBe(true);
    expect(within(frame).getAllByRole('alert')).toHaveLength(1);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
