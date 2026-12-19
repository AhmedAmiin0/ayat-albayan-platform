import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { InAppNoticeShowcase } from '@ab/web-kit/classroom/flow/InAppNotice/InAppNotice.showcase';

it('draws the notice in every direction and theme, Chrome offered on Android (RTL) only', () => {
  render(<InAppNoticeShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = within(screen.getByRole('region', { name: key }));
    expect(frame.getByRole('button', { name: t.classroom.inApp.copyLink })).toBeTruthy();
    const chrome = frame.queryAllByRole('button', { name: t.classroom.inApp.openChrome });
    expect(chrome).toHaveLength(key.startsWith('rtl') ? 1 : 0);
  }
});
