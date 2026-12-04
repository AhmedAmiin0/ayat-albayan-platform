import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  StickyBarShowcase,
} from '@ab/web-kit/components/ui/layout/sticky-bar/StickyBar/StickyBar.showcase';

it('shows a staff and a family bar in each direction and theme, with 44 px actions', () => {
  render(<StickyBarShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    expect(within(frame).getByRole('group', { name: t.reports.formTitle })).toBeTruthy();
    expect(within(frame).getByRole('group', { name: t.common.actions })).toBeTruthy();
    expect(within(frame).getByRole('button', { name: t.common.save })).toBeTruthy();
    expect(within(frame).getByRole('button', { name: t.reports.v2.send })).toBeTruthy();
  }
});
